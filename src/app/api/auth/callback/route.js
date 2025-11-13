import { NextResponse } from 'next/server';

export async function GET(request) {
    const url = new URL(request.url);
    const code = url.searchParams.get('code');

    if (!code) {
        return NextResponse.redirect(new URL('/?error=auth_failed', request.url));
    }

    // --- CookieからOCRテキストを読み取る ---
    const scheduleDataCookie = request.cookies.get('tempScheduleData');
    
    let fullText = null;
    if (scheduleDataCookie) {
        fullText = decodeURIComponent(scheduleDataCookie.value);
    }

    if (!fullText) {
        return NextResponse.redirect(new URL('/?error=no_data', request.url));
    }

    const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
    const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
    const REDIRECT_URI = 'http://localhost:3000/api/auth/callback';

    try {
        // トークン取得
        const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                code,
                client_id: CLIENT_ID,
                client_secret: CLIENT_SECRET,
                redirect_uri: REDIRECT_URI,
                grant_type: 'authorization_code',
            }),
        });

        const tokenData = await tokenResponse.json();
        if (!tokenResponse.ok) throw new Error('トークン取得失敗');

        const accessToken = tokenData.access_token;

        // --- OCRテキスト解析（略） ---
        let summary = '予定 (ScanCalより)';
        let startTime = null;
        let endTime = null;
        const dateMatch = fullText.match(/(\d{1,2})[月\/\.](\d{1,2})[日]?/);
        const timeMatch = fullText.match(/(\d{1,2})[時:\.](\d{2})[分]?/);
        
        if (dateMatch && timeMatch) {
            const year = new Date().getFullYear();
            const month = dateMatch[1].padStart(2, '0');
            const day = dateMatch[2].padStart(2, '0');
            const hour = timeMatch[1].padStart(2, '0');
            const minute = timeMatch[2];
            
            startTime = `${year}-${month}-${day}T${hour}:${minute}:00+09:00`;
            const endDate = new Date(startTime);
            endDate.setHours(endDate.getHours() + 1);
            endTime = endDate.toISOString();

            summary = fullText.replace(/(\d{1,2})[月\/\.](\d{1,2})[日]?/g, '')
                              .replace(/(\d{1,2})[時:\.](\d{2})[分]?/g, '')
                              .trim()
                              .substring(0, 100);
        }

        const scheduleEvent = {
            summary,
            description: `--- OCRから抽出 ---\n${fullText}`,
            start: { dateTime: startTime || new Date().toISOString(), timeZone: 'Asia/Tokyo' },
            end: { dateTime: endTime || new Date(Date.now() + 60 * 60 * 1000).toISOString(), timeZone: 'Asia/Tokyo' },
        };

        const calendarResponse = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(scheduleEvent),
        });

        if (!calendarResponse.ok) throw new Error('カレンダー登録失敗');

        // ✅ クッキー削除をレスポンスで実施
        const response = NextResponse.redirect(new URL('/?status=success', request.url));
        response.cookies.delete('tempScheduleData');
        return response;

    } catch (error) {
        console.error('Callback処理エラー:', error);
        return NextResponse.redirect(new URL('/?error=server_error', request.url));
    }
}
