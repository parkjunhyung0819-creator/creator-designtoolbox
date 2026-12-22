(() => {
  if (window.__CTB_HUB_BAR_MOUNTED__) return;
  window.__CTB_HUB_BAR_MOUNTED__ = true;

  const ACCOUNT_TEXT = '21091039451907';
  const TOSS_URL = 'supertoss://send?amount=0&bank=%ED%95%98%EB%82%98%EC%9D%80%ED%96%89&accountNo=21091039451907&origin=qr';

  const host = document.createElement('div');
  host.id = 'ctb-hub-bar-host';
  host.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:2147483000;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;';
  const shadow = host.attachShadow({ mode: 'open' });

  shadow.innerHTML = `
    <style>
      * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif; }
      .pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: rgba(20, 22, 28, 0.9);
        color: #f4f5f7;
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 999px;
        padding: 5px 8px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        font-size: 12px;
        font-weight: 600;
      }
      .pill a, .pill button {
        all: unset;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 5px 9px;
        border-radius: 999px;
        color: #f4f5f7;
        transition: background 0.15s ease;
      }
      .pill a:hover, .pill button:hover { background: rgba(255, 255, 255, 0.14); }
      .pill .cheer { background: #ffcf43; color: #141519; font-weight: 700; }
      .pill .cheer:hover { background: #ffd96a; }
      .pill .close-mini { padding: 4px 7px; color: #b7bcc8; }
      .reopen {
        all: unset;
        cursor: pointer;
        display: none;
        width: 34px;
        height: 34px;
        border-radius: 999px;
        background: rgba(20, 22, 28, 0.85);
        color: #fff;
        border: 1px solid rgba(255, 255, 255, 0.18);
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.25);
        align-items: center;
        justify-content: center;
        font-size: 15px;
      }
      .backdrop {
        display: none;
        position: fixed;
        inset: 0;
        background: rgba(10, 12, 18, 0.65);
        backdrop-filter: blur(4px);
        align-items: center;
        justify-content: center;
        padding: 16px;
      }
      .backdrop.open { display: flex; }
      .modal {
        width: min(460px, 100%);
        background: #ffffff;
        color: #15161a;
        border-radius: 18px;
        padding: 22px;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
      }
      .m-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
      .m-head h3 { margin: 0; font-size: 17px; }
      .m-x {
        all: unset; cursor: pointer; width: 30px; height: 30px; border-radius: 999px;
        background: #f0f1f4; display: inline-flex; align-items: center; justify-content: center; font-size: 16px;
      }
      .notice {
        background: #eef4ff; border: 1px solid #c5d8ff; color: #17358a;
        border-radius: 10px; padding: 11px 13px; font-size: 13px; line-height: 1.5; margin-bottom: 14px;
      }
      .row { display: flex; gap: 16px; align-items: center; flex-wrap: wrap; }
      .qr {
        width: 148px; background: #141519; border-radius: 12px; padding: 10px; text-align: center; flex-shrink: 0;
      }
      .qr img { width: 100%; display: block; border-radius: 6px; }
      .qr span { display: block; margin-top: 6px; font-size: 11px; color: #c5c8d2; }
      .info { flex: 1; min-width: 190px; }
      .label { font-size: 12px; color: #5a5d66; font-weight: 700; margin-bottom: 4px; }
      .acct { font-size: 16px; font-weight: 800; margin-bottom: 12px; word-break: break-all; }
      .btns { display: flex; flex-wrap: wrap; gap: 8px; }
      .m-btn {
        all: unset; cursor: pointer; padding: 8px 12px; border-radius: 8px; font-size: 13px; font-weight: 700;
        background: #15161a; color: #fff; text-align: center;
      }
      .m-btn.sec { background: #efefe9; color: #15161a; border: 1px solid #d7d8d2; }
      .copied { font-size: 12px; color: #0a7a42; font-weight: 700; margin-top: 8px; min-height: 18px; }
    </style>
    <div class="pill" id="pill">
      <a href="../../index.html" title="전체 무료 도구 목록으로 이동">← 전체 도구</a>
      <button type="button" class="cheer" id="open-cheer">☕ 개발자 응원</button>
      <button type="button" class="close-mini" id="hide-pill" title="바 접기">×</button>
    </div>
    <button type="button" class="reopen" id="reopen" title="전체 도구 / 개발자 응원 열기">☕</button>
    <div class="backdrop" id="backdrop">
      <div class="modal" role="dialog" aria-modal="true" aria-label="개발자 응원하기">
        <div class="m-head">
          <h3>☕ 개발자 응원하기</h3>
          <button type="button" class="m-x" id="close-modal" aria-label="닫기">×</button>
        </div>
        <div class="notice">
          <strong>후원 여부와 관계없이 모든 기능은 100% 동일하게 무료입니다.</strong><br>
          후원 시 추가 기능이나 별도 혜택은 제공되지 않으며, 순수한 개발자 응원 목적의 자발적 후원입니다.
        </div>
        <div class="row">
          <div class="qr">
            <img src="../../assets/toss-qr.png" alt="토스 익명 송금 QR 코드">
            <span>토스 / 카메라 스캔</span>
          </div>
          <div class="info">
            <div class="label">토스 익명 송금 / 계좌</div>
            <div class="acct">하나은행 21091039451907</div>
            <div class="btns">
              <button type="button" class="m-btn" id="copy-btn">계좌번호 복사</button>
              <a class="m-btn sec" href="${TOSS_URL}">토스 앱 열기</a>
            </div>
            <div class="copied" id="copied-msg"></div>
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(host);

  const pill = shadow.getElementById('pill');
  const reopen = shadow.getElementById('reopen');
  const backdrop = shadow.getElementById('backdrop');
  const copiedMsg = shadow.getElementById('copied-msg');

  shadow.getElementById('hide-pill').addEventListener('click', () => {
    pill.style.display = 'none';
    reopen.style.display = 'inline-flex';
  });
  reopen.addEventListener('click', () => {
    reopen.style.display = 'none';
    pill.style.display = 'inline-flex';
  });
  shadow.getElementById('open-cheer').addEventListener('click', () => {
    copiedMsg.textContent = '';
    backdrop.classList.add('open');
  });
  shadow.getElementById('close-modal').addEventListener('click', () => {
    backdrop.classList.remove('open');
  });
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.classList.remove('open');
  });
  shadow.getElementById('copy-btn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(ACCOUNT_TEXT);
      copiedMsg.textContent = '✓ 계좌번호가 복사되었습니다!';
    } catch {
      const ta = document.createElement('textarea');
      ta.value = ACCOUNT_TEXT;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      copiedMsg.textContent = '✓ 계좌번호가 복사되었습니다!';
    }
  });
})();
