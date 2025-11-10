'use client';

import { useEffect, useState } from 'react'; 
// ====================================================================
// 画像をBase64形式に変換し、/api/ocr に送信するメインロジック
// ====================================================================
const handleImageSelection = (event) => {
    const fileList = event.target.files;
    if (fileList.length === 0) {
        console.log("ファイルが選択されていません。");
        return;
    }
    const imageFile = fileList[0];
    
    // 画像ファイルをBase64形式で読み込む処理を開始
    const reader = new FileReader();

    reader.onload = async () => {
        // 1. Base64文字列を取得
        const base64Image = reader.result;
        
        // 2. サーバーレスAPI Route (/api/ocr) を呼び出す
        try {
            const response = await fetch('/api/ocr', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                // Base64データを送信
                body: JSON.stringify({ base64Image }), 
            });

            const result = await response.json();
            
            // 3. 結果を画面に表示
            const resultsArea = document.querySelector('#results-area p');
            if (result.success) {
                // Vision AIから抽出されたテキストを取得
                const fullText = result.visionData.responses[0]?.fullTextAnnotation?.text || "テキストを抽出できませんでした。";
                
                resultsArea.textContent = `OCR抽出テキスト:\n${fullText}`;
                console.log("OCR結果:", fullText);
                // 1. 消える前に、OCR結果をブラウザに一時保存
                document.cookie = `tempScheduleData=${encodeURIComponent(fullText)}; path=/; max-age=300`; // 5分間有効
                
                // 2. 認証画面に遷移
                window.location.href = '/api/auth/google-login';
                // 次のステップ: ここでスケジュール情報の解析を行う

            } else {
                resultsArea.textContent = `OCRエラー: ${result.error || "不明なエラー"}`;
            }

        } catch (error) {
            console.error("API呼び出しエラー:", error);
            document.querySelector('#results-area p').textContent = "通信エラーが発生しました。";
        }
    };

    // ファイルリーダーで画像ファイルをData URL（Base64）形式で読み込む
    reader.readAsDataURL(imageFile);
};


// ====================================================================
// コンポーネント定義 (ページのHTML構造)
// ====================================================================

export default function HomePage() {
  
  // DOMのレンダリング後にイベントリスナーを設定する
  useEffect(() => {
    // 画面に要素が描画された後に要素を取得
    const cameraInput = document.querySelector('#cameraInput');
    const scanButton = document.querySelector('#scanButton');

    if (cameraInput && scanButton) {
      // イベントリスナーのセットアップ
      cameraInput.addEventListener('change', handleImageSelection);
      scanButton.addEventListener('click', () => {
        cameraInput.click(); // 見栄えの良いボタンで隠れたinputを起動
      });
    }

    // クリーンアップ処理 (ページ遷移時にメモリリークを防ぐ)
    return () => {
      if (cameraInput) {
        cameraInput.removeEventListener('change', handleImageSelection);
      }
    };
  }, []); // []で初回レンダリング時のみ実行

  // アプリのHTMLコンテンツをReactのJSX形式で返す
  return (
    <div id="app">
      <h1>塾用自動スケージュール記入</h1>
      <div className="input-section">
        <h2>撮影</h2>
        {/* input, button にIDを付与して、useEffectで使えるようにする */}
        <input type="file" accept="image/*" capture="environment" id="cameraInput" />
        <button id="scanButton">画像をスキャンしてデータを抽出</button>
      </div>
      <section id="results-area">
        <h2>抽出結果</h2>
        <p>撮影した画像からテキストを抽出した結果がここに表示されます。</p>
      </section>
    </div>
  );
}