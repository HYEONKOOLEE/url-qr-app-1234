document.addEventListener('DOMContentLoaded', () => {
    // ----------------------------------------------------
    // 준비물: HTML 화면에서 버튼이나 입력창, 보여줄 공간을 찾아옵니다.
    // ----------------------------------------------------
    const urlInput = document.getElementById('url-input'); // 주소 적는 칸
    const shortenBtn = document.getElementById('shorten-btn'); // 요술봉 버튼 (줄이기)
    const errorMessage = document.getElementById('error-message'); // 빨간색 에러 글씨
    const loadingSpinner = document.getElementById('loading-spinner'); // 빙빙 도는 로딩 그림
    const resultBox = document.getElementById('result-box'); // 완성된 결과 화면
    const shortenedUrl = document.getElementById('shortened-url'); // 짧아진 주소 텍스트
    const copyBtn = document.getElementById('copy-btn'); // 복사하기 버튼
    const qrcodeDiv = document.getElementById('qrcode'); // QR 코드가 그려질 도화지
    const downloadBtn = document.getElementById('download-btn'); // 저장 버튼

    let currentShortUrl = ""; // 지금 화면에 나온 짧은 주소를 임시로 기억합니다.

    // ----------------------------------------------------
    // 동작 1: [단축 & QR 만들기] 버튼을 눌렀을 때 할 일 지정
    // ----------------------------------------------------
    shortenBtn.addEventListener('click', async () => {
        const longUrl = urlInput.value.trim(); // 사용자가 적은 글씨에서 앞뒤 공백을 없앱니다.

        // 만약 아무것도 안 적었거나 주소 형태가 아니면 혼냅니다.
        if (!longUrl || !longUrl.startsWith('http')) {
            showError("인터넷 주소를 정확히 (http:// 또는 https:// 포함) 입력해주세요.");
            return;
        }

        // 문제가 없다면, 이제 일할 준비를 합니다. (에러 끄고, 로딩 켜기)
        hideError();
        resultBox.classList.add('hidden'); // 이전 결과는 숨김
        loadingSpinner.classList.remove('hidden'); // 로딩 화면 보여주기

        try {
            // is.gd 라는 무상 서비스에 연락해서 주소를 짧게 바꿔달라고 합니다.
            // encodeURIComponent()는 슬래시(/)나 특수문자가 꼬이지 않게 보호 포장해줍니다.
            const response = await fetch(`https://is.gd/create.php?format=json&url=${encodeURIComponent(longUrl)}`);
            const data = await response.json();

            // 만약 서버에서 주소를 못 줄였다고 에러 코드를 주면
            if (data.errorcode) {
                throw new Error("주소를 줄이는 데 실패했습니다. 주소가 올바른지 확인해주세요.");
            }

            // 만약 무사히 줄여서 돌려줬다면
            currentShortUrl = data.shorturl;

            // 화면에 짧은 주소를 글씨로 보여주고 링크도 연결합니다.
            shortenedUrl.textContent = currentShortUrl;
            shortenedUrl.href = currentShortUrl;

            // 로딩을 끄고 결과 화면을 짜잔! 하고 보여줍니다.
            loadingSpinner.classList.add('hidden');
            resultBox.classList.remove('hidden');

            // --- QR 코드를 그리는 코드는 3단계에서 이 자리에 들어옵니다 ---
            generateQRCode(currentShortUrl);
            // -------------------------------------------------------

        } catch (error) {
            // 인터넷이 끊겼거나 오류가 났을 때 대처법
            loadingSpinner.classList.add('hidden');
            showError("통신 문제: " + error.message);
        }
    });

    // ----------------------------------------------------
    // 동작 2: [복사하기] 버튼을 눌렀을 때 할 일
    // ----------------------------------------------------
    copyBtn.addEventListener('click', async () => {
        if (!currentShortUrl) return; // 주소가 없으면 취소

        try {
            // 요즘 브라우저의 클립보드(복사 공간)에 텍스트를 집어넣습니다.
            await navigator.clipboard.writeText(currentShortUrl);

            // 복사되었다고 버튼 디자인을 잠깐 초록색(성공)으로 바꿉니다.
            const originalHtml = copyBtn.innerHTML;
            copyBtn.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                </svg>
                <span class="text-xs font-semibold text-green-600">완료!</span>
            `;
            // 2초 뒤에 원래 버튼 모양으로 되돌립니다.
            setTimeout(() => {
                copyBtn.innerHTML = originalHtml;
            }, 2000);
        } catch (err) {
            alert('복사하기 기능을 지원하지 않는 브라우저입니다.');
        }
    });

    // ----------------------------------------------------
    // 간단한 도움말 함수 (에러 메시지 보여주고 끄기)
    // ----------------------------------------------------
    function showError(message) {
        errorMessage.textContent = message;
        errorMessage.classList.remove('hidden');
    }

    function hideError() {
        errorMessage.classList.add('hidden');
    }

    // ----------------------------------------------------
    // 동작 3: QR 코드를 그리는 함수 (3단계)
    // ----------------------------------------------------
    function generateQRCode(text) {
        // 기존에 그려져 있던 그림을 싹 지우고 새 도화지를 놓습니다.
        qrcodeDiv.innerHTML = "";

        // qrcode.js 도구에게 일을 시킵니다: "이 텍스트로 가로세로 150 픽셀짜리 네모난 QR 만들어줘!"
        new QRCode(qrcodeDiv, {
            text: text,
            width: 150,
            height: 150,
            colorDark: "#000000",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
        });
    }

    // ----------------------------------------------------
    // 동작 4: [QR 코드 디자인 다운로드] 버튼 동작
    // ----------------------------------------------------
    downloadBtn.addEventListener('click', () => {
        // qrcode.js가 그림판(Canvas) 또는 진짜 이미지(Img) 태그를 만들어 줍니다.
        // 스마트폰이나 브라우저에 따라 형식이 다를 수 있어서 두 가지 경우를 다 체크합니다.
        const canvas = qrcodeDiv.querySelector("canvas");
        const img = qrcodeDiv.querySelector("img");

        let imageUrl = "";

        // 먼저 진짜 이미지에 내용물이 있는지 봅니다.
        if (img && img.src && img.src.length > 50) {
            imageUrl = img.src;
        } else if (canvas) {
            // 만약 그림판(Canvas)이라면 데이터를 이미지 URL 형태로 변환합니다.
            imageUrl = canvas.toDataURL("image/png");
        } else {
            // 둘 다 안 보이면 아직 컴퓨터가 다 안 그린 겁니다.
            alert("QR 코드가 아직 준비되지 않았습니다. 잠시만 다시 눌러주세요.");
            return;
        }

        // 인터넷 창에 안 보이게 클릭 가능한 비밀 링크(<a>)를 하나 만듭니다.
        const link = document.createElement("a");
        link.href = imageUrl; // 다운받을 그림 위치 지정
        link.download = "my_qrcode.png"; // 저장될 팔 파일 이름
        document.body.appendChild(link); // 잠깐 화면에 달았다가
        link.click(); // 몰래 광클 시키고
        document.body.removeChild(link); // 다시 떼어냅니다!
    });
});
