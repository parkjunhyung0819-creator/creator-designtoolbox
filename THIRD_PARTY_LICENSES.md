# Third-Party Open Source Licenses & Notices

이 프로젝트(크리에이터 공구함)는 오프라인 실행을 지원하기 위해 아래의 제3자 오픈소스 라이브러리 및 글꼴을 각 도구 폴더 내부에 포함하고 있습니다.
모든 개별 라이선스 전문과 저작권 고지는 각 도구의 `licenses/` 폴더 또는 `LICENSES.txt` 파일에 원본 그대로 보존되어 있습니다.

## 1. GPL / LGPL 계열 컴포넌트 및 소스 출처

- **@ffmpeg/core** `0.12.10` — **GPL-2.0-or-later**
  - 사용 도구: `tools/alexander-converter` (FFmpeg WebAssembly single-thread core, unmodified worker bundle)
  - 패키지: https://www.npmjs.com/package/@ffmpeg/core/v/0.12.10
  - Upstream 소스 & 빌드 스크립트:
    - https://github.com/ffmpegwasm/ffmpeg.wasm/tree/v0.12.10
    - https://github.com/ffmpegwasm/ffmpeg.wasm/tree/main/build
    - https://ffmpeg.org/download.html
  - 라이선스 전문: `tools/alexander-converter/licenses/GPL-2.txt`, `GPL-3.txt`, `LGPL-2.1.txt`

- **libheif-js** `1.23.7` — **LGPL-3.0**
  - 사용 도구: `tools/alexander-converter`
  - 패키지: https://www.npmjs.com/package/libheif-js/v/1.23.7
  - 라이선스 전문: `tools/alexander-converter/licenses/libheif-js-LICENSE.txt`, `libheif.txt`

## 2. 글꼴 (SIL Open Font License 1.1)

- **@fontsource-variable/noto-sans-kr** `5.3.2` — **OFL-1.1**
  - https://www.npmjs.com/package/@fontsource-variable/noto-sans-kr/v/5.3.2
- **Pretendard Variable** — **OFL-1.1** (Copyright (c) 2021, Kil Hyung-jin)
  - https://github.com/orioncactus/pretendard
- **Liberation Fonts** — **OFL-1.1** (`tools/jebonsil/licenses/Liberation.txt`)

## 3. Permissive 오픈소스 라이브러리 (MIT / Apache-2.0 / ISC / BSL / Zlib)

| 패키지 | 버전 | 라이선스 | 링크 |
| :--- | :--- | :--- | :--- |
| `@jsquash/avif` | 2.1.1 | Apache-2.0 | https://www.npmjs.com/package/@jsquash/avif/v/2.1.1 |
| `@tesseract.js-data/eng` | 1.0.0 | MIT | https://www.npmjs.com/package/@tesseract.js-data/eng/v/1.0.0 |
| `@tesseract.js-data/kor` | 1.0.0 | MIT | https://www.npmjs.com/package/@tesseract.js-data/kor/v/1.0.0 |
| `tesseract.js` | 5.1.1 | Apache-2.0 | https://www.npmjs.com/package/tesseract.js/v/5.1.1 |
| `tesseract.js-core` | 5.1.1 | Apache-2.0 | https://www.npmjs.com/package/tesseract.js-core/v/5.1.1 |
| `ag-psd` | 34.2.8 | MIT | https://www.npmjs.com/package/ag-psd/v/34.2.8 |
| `clipper-lib` | 6.4.2 | BSL-1.0 | https://www.npmjs.com/package/clipper-lib/v/6.4.2 |
| `culori` | 4.0.2 | MIT | https://www.npmjs.com/package/culori/v/4.0.2 |
| `fflate` | 0.8.4 | MIT | https://www.npmjs.com/package/fflate |
| `gifenc` | 1.0.3 | MIT | https://www.npmjs.com/package/gifenc/v/1.0.3 |
| `jszip` | 3.10.1 | MIT OR GPL-3.0-or-later | https://www.npmjs.com/package/jszip/v/3.10.1 |
| `lucide` | 1.94.0 | ISC | https://www.npmjs.com/package/lucide/v/1.94.0 |
| `marked` | 12.0.2 | MIT | https://www.npmjs.com/package/marked/v/12.0.2 |
| `opentype.js` | 1.3.4 | MIT | https://www.npmjs.com/package/opentype.js/v/1.3.4 |
| `pako` | 2.1.0 | MIT AND Zlib | https://www.npmjs.com/package/pako/v/2.1.0 |
| `papaparse` | 5.7.2 | MIT | https://www.npmjs.com/package/papaparse/v/5.7.2 |
| `pdf-lib` (+ `@pdf-lib/standard-fonts`, `@pdf-lib/upng`) | 1.17.1 | MIT | https://www.npmjs.com/package/pdf-lib/v/1.17.1 |
| `pdfjs-dist` (+ `cmaps`) | 3.11.174 | Apache-2.0 | https://www.npmjs.com/package/pdfjs-dist/v/3.11.174 |
| `Mozilla PDF.js` (+ Adobe CMaps, PDFium/Foxit fonts) | 5.6.205 | Apache-2.0 / BSD-3-Clause | `tools/jebonsil/licenses/NOTICE.txt` |
| `three` (Three.js) | bundled | MIT | https://github.com/mrdoob/three.js |
| `tslib` | bundled | 0BSD | https://github.com/microsoft/tslib |
| `@noble/hashes` | bundled | MIT | https://github.com/paulmillr/noble-hashes |
| `utif` | 3.1.0 | MIT | https://www.npmjs.com/package/utif/v/3.1.0 |
| `wawoff2` | 2.0.1 | MIT | https://www.npmjs.com/package/wawoff2/v/2.0.1 |
| `xlsx` (SheetJS) | 0.18.5 | Apache-2.0 | https://www.npmjs.com/package/xlsx/v/0.18.5 |

## 4. 상표권 고지

문서 및 기능 호환성 설명에 언급된 제3자 소프트웨어·서비스·상표는 각 권리자의 자산이며 본 프로젝트와 제휴 관계가 없습니다.
