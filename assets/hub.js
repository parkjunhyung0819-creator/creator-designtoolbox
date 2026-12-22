(() => {
  const ACCOUNT_TEXT = '21091039451907';
  const ACCOUNT_DISPLAY = '하나은행 21091039451907';
  const TOSS_URL = 'supertoss://send?amount=0&bank=%ED%95%98%EB%82%98%EC%9D%80%ED%96%89&accountNo=21091039451907&origin=qr';
  const HUB_SCRIPT_RE = /<script\s+src="\.\.\/\.\.\/shared\/hub-bar\.js"[^>]*><\/script>/gi;

  const root = document.documentElement;
  const savedTheme = localStorage.getItem('toolbox_theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const applyTheme = (theme) => {
    root.setAttribute('data-theme', theme);
    localStorage.setItem('toolbox_theme', theme);
    const btn = document.getElementById('theme-toggle');
    if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
  };
  applyTheme(savedTheme || (prefersDark ? 'dark' : 'light'));

  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
  }

  let toastTimer = null;
  const showToast = (msg) => {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  };

  const copyAccount = async () => {
    try {
      await navigator.clipboard.writeText(ACCOUNT_TEXT);
      showToast('계좌번호 복사 완료: ' + ACCOUNT_DISPLAY);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = ACCOUNT_TEXT;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('계좌번호 복사 완료: ' + ACCOUNT_DISPLAY);
    }
  };

  document.querySelectorAll('[data-copy-account]').forEach((btn) => {
    btn.addEventListener('click', copyAccount);
  });

  document.querySelectorAll('[data-toss-link]').forEach((a) => {
    a.setAttribute('href', TOSS_URL);
  });

  const modal = document.getElementById('support-modal');
  document.querySelectorAll('[data-open-support]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (modal && typeof modal.showModal === 'function') modal.showModal();
      else document.getElementById('support')?.scrollIntoView({ behavior: 'smooth' });
    });
  });
  document.querySelectorAll('[data-close-support]').forEach((btn) => {
    btn.addEventListener('click', () => modal?.close());
  });
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.close();
    });
  }

  const detectGitHubRepo = () => {
    const host = location.hostname || '';
    if (host.endsWith('.github.io')) {
      const user = host.slice(0, -'.github.io'.length);
      const segs = location.pathname.split('/').filter(Boolean);
      const repo = segs.length > 0 && !segs[0].endsWith('.html') ? segs[0] : `${user}.github.io`;
      return `https://github.com/${user}/${repo}`;
    }
    return '';
  };

  const repoUrl = detectGitHubRepo();
  if (repoUrl) {
    document.querySelectorAll('[data-github-repo]').forEach((a) => {
      a.href = repoUrl;
      a.hidden = false;
    });
    document.querySelectorAll('[data-github-zip]').forEach((a) => {
      a.href = `${repoUrl}/archive/refs/heads/main.zip`;
      a.hidden = false;
    });
  }

  const grid = document.getElementById('tools-grid');
  if (!grid || !Array.isArray(window.TOOLBOX_MANIFEST)) return;

  const tools = window.TOOLBOX_MANIFEST;
  let activeCategory = 'all';
  let searchQuery = '';
  const ALREADY_COMPRESSED = /\.(zip|png|jpg|jpeg|webp|avif|woff2|gz)$/i;

  const downloadToolZip = async (tool, btn) => {
    if (location.protocol === 'file:') {
      showToast(`이미 오프라인 상태입니다. tools/${tool.slug}/ 폴더를 바로 사용하세요!`);
      return;
    }
    if (typeof window.JSZip === 'undefined') {
      showToast('ZIP 라이브러리를 불러오지 못했습니다. 페이지를 새로고침해 주세요.');
      return;
    }

    const origText = btn.textContent;
    btn.disabled = true;
    try {
      const zip = new window.JSZip();
      const folderName = tool.downloadName.replace(/\.zip$/i, '');
      const rootFolder = zip.folder(folderName);
      const files = tool.files;
      let done = 0;
      const concurrency = 4;
      let cursor = 0;

      const worker = async () => {
        while (cursor < files.length) {
          const idx = cursor++;
          const file = files[idx];
          const encodedPath = file.path.split('/').map(encodeURIComponent).join('/');
          const url = `./tools/${encodeURIComponent(tool.slug)}/${encodedPath}`;
          const res = await fetch(url);
          if (!res.ok) throw new Error(`파일 불러오기 실패 (${res.status}): ${file.path}`);

          if (file.path === 'index.html') {
            const htmlText = (await res.text()).replace(HUB_SCRIPT_RE, '');
            rootFolder.file(file.path, htmlText, { compression: 'DEFLATE', compressionOptions: { level: 5 } });
          } else {
            const buf = await res.arrayBuffer();
            const isCompressed = ALREADY_COMPRESSED.test(file.path);
            rootFolder.file(file.path, buf, isCompressed
              ? { compression: 'STORE' }
              : { compression: 'DEFLATE', compressionOptions: { level: 5 } }
            );
          }

          done++;
          btn.textContent = `준비 중 ${Math.round((done / files.length) * 80)}%`;
        }
      };

      await Promise.all(Array.from({ length: Math.min(concurrency, files.length) }, worker));

      btn.textContent = '압축 중 85%';
      const blob = await zip.generateAsync({ type: 'blob' }, (meta) => {
        const pct = 80 + Math.round((meta.percent || 0) * 0.2);
        btn.textContent = `압축 중 ${pct}%`;
      });

      const a = document.createElement('a');
      const objUrl = URL.createObjectURL(blob);
      a.href = objUrl;
      a.download = tool.downloadName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objUrl), 5000);
      showToast(`${tool.downloadName} 다운로드가 시작되었습니다!`);
    } catch (err) {
      console.error(err);
      showToast('ZIP 생성 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  };

  const renderTools = () => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = tools.filter((t) => {
      if (activeCategory !== 'all' && t.category !== activeCategory) return false;
      if (!q) return true;
      const hay = `${t.name} ${t.sub} ${t.desc} ${t.categoryLabel} ${t.tags.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });

    grid.innerHTML = '';
    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = '조건에 맞는 도구가 없습니다. 검색어를 지워보세요.';
      grid.appendChild(empty);
      return;
    }

    for (const tool of filtered) {
      const card = document.createElement('article');
      card.className = 'tool-card';
      card.style.setProperty('--card-accent', tool.accent);

      card.innerHTML = `
        <div class="card-top">
          <span class="cat-badge"><span class="cat-dot"></span>${tool.categoryLabel}</span>
          <span class="size-badge">오프라인 약 ${tool.approxZipMB} MB</span>
        </div>
        <h2>${tool.name}</h2>
        <div class="tool-sub">${tool.sub}</div>
        <p class="tool-desc">${tool.desc}</p>
        <div class="tag-list">${tool.tags.map((tag) => `<span class="tag">${tag}</span>`).join('')}</div>
        ${tool.note ? `<p class="tool-note">※ ${tool.note}</p>` : ''}
        <div class="card-actions">
          <a class="btn btn-primary" href="./tools/${tool.slug}/index.html">웹에서 실행</a>
          <button type="button" class="btn" data-dl-slug="${tool.slug}">ZIP 다운로드</button>
        </div>
      `;

      const dlBtn = card.querySelector('[data-dl-slug]');
      dlBtn.addEventListener('click', () => downloadToolZip(tool, dlBtn));
      grid.appendChild(card);
    }
  };

  document.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-filter]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.getAttribute('data-filter');
      renderTools();
    });
  });

  const searchInput = document.getElementById('tool-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderTools();
    });
  }

  renderTools();
})();
