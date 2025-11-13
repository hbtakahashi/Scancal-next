// scancal-next/src/app/api/auth/google-login/route.js

import { NextResponse } from 'next/server';

export async function GET() {
    // 1. .env.localからクライアント情報を取得
    const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
    
    // 認証が完了した後にGoogleが結果を返すURL
    const REDIRECT_URI = `${process.env.NEXT_PUBLIC_URL}/api/auth/callback`; 

    console.log("GCPに登録すべきURI:", REDIRECT_URI);
    
    // Googleカレンダーの予定を作成・編集するための権限 (スコープ)
    const SCOPE = 'https://www.googleapis.com/auth/calendar.events'; 
    
    // ユーザーが認証後にアプリに戻ってきたときに状態を維持するためのランダムな値
    const STATE = Math.random().toString(36).substring(2, 15); 
    
    // 2. Googleの認証エンドポイントURLを構築
    const googleAuthUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    googleAuthUrl.searchParams.set('client_id', CLIENT_ID);
    googleAuthUrl.searchParams.set('redirect_uri', REDIRECT_URI);
    googleAuthUrl.searchParams.set('response_type', 'code'); // 認証コードを要求
    googleAuthUrl.searchParams.set('scope', SCOPE);
    googleAuthUrl.searchParams.set('state', STATE);
    googleAuthUrl.searchParams.set('access_type', 'offline'); // リフレッシュトークン（長期アクセス権）を要求
    googleAuthUrl.searchParams.set('prompt', 'consent'); // 毎回同意画面を表示させる（開発時推奨）

    // 3. ユーザーを認証URLへリダイレクト
    return NextResponse.redirect(googleAuthUrl.toString());
}