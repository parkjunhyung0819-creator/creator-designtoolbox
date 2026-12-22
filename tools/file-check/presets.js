const tags5 = [
    "전체",
    "정상 확인",
    "누락 확인",
    "중복 확인",
    "의심 항목",
    "사용자 확인",
    "분석 불가",
    "외부 의존성",
  ],
  colors5 = ["#999999", "#377761", "#da3927", "#6756ba", "#e98520", "#bc842f", "#707579", "#357ac1"];
const env5 = () => ({
  skipCache: false,
  skipSys: false,
  env: "",
  software: "",
  fonts: "",
  message: "",
  pathLimit: 240,
});
const cache5 =
    /(^|\/)(node_modules|\.cache|Cache|__pycache__|Library\/(Artifacts|ShaderCache)|Temp|obj|\.godot\/imported|DerivedDataCache)(\/|$)|\.(bak|tmp|swp)$/i,
  sys5 = /(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini|__MACOSX)(\/|$)/i;
const cat5 = (s) => {
  let x = ext(s);
  return s.endsWith("/")
    ? "폴더"
    : /^(png|jpe?g|gif|bmp|webp|svg|tiff?|hdr|exr)$/.test(x)
      ? "이미지"
      : /^(mp4|mov|m4v|wav|flac|mp3|avi|webm|aif|ogg)$/.test(x)
        ? "미디어"
        : /^(otf|ttf|woff2?)$/.test(x)
          ? "폰트"
          : /^(psd|psb|ai|indd|idml|pdf)$/.test(x)
            ? "디자인"
            : /^(mtl|obj|glb|gltf|blend|fbx|unity|prefab|mat|tscn|res|asset|meta)$/.test(x)
              ? "3D·게임"
              : /^(js|css|html|jsx?|ts|tsx|py|xml|json|mjs|gd|cs)$/.test(x)
                ? "코드"
                : "기타";
};
const fix5 = [
  "",
  "선택 범위에서 대상을 찾았습니다.",
  "상대 경로와 대소문자를 확인하고 원본 상위 폴더를 다시 선택하세요.",
  "같은 데이터의 참조 위치를 확인한 뒤 복사본의 포함 여부를 정하세요.",
  "원본 앱에서 파일을 열거나 경로를 짧게 정리하세요.",
  "사용 중인 프로그램 안에서 경로와 연결 상태를 확인하세요.",
  "원본 앱의 패키지 또는 수집 기능으로 검사하세요.",
  "오프라인 사용 전 로컬 사본과 사용 권한을 확인하세요.",
];
