// scancal-next/src/app/api/ocr/route.js

import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const { base64Image } = await request.json(); 
    
    // サーバー側でのみアクセス可能なAPIキーを取得
    const apiKey = process.env.VISION_API_KEY; 

    if (!apiKey) {
      return NextResponse.json({ error: 'サーバー側のAPIキーが未設定です。' }, { status: 500 });
    }

    // --- Google Cloud Vision AIへのリクエスト処理 ---
    
    const visionApiUrl = `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`;
    
    const apiRequestBody = {
        requests: [{
            image: { content: base64Image.split(',')[1] }, // Base64のデータ部分のみ抽出
            features: [{ type: 'TEXT_DETECTION' }], // テキスト検出をリクエスト
        }]
    };

    const response = await fetch(visionApiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(apiRequestBody),
    });

    const visionResult = await response.json();

    if (!response.ok) {
        console.error('Vision API エラー:', visionResult);
        return NextResponse.json({ error: 'Vision APIでエラーが発生しました。' }, { status: 500 });
    }
    
    // -------------------------------------------------------------------

    // Vision AIの結果をフロントエンドに返す
    return NextResponse.json({ success: true, visionData: visionResult });

  } catch (error) {
    console.error('OCR処理エラー:', error);
    return NextResponse.json({ error: 'OCR処理中にエラーが発生しました。' }, { status: 500 });
  }
}