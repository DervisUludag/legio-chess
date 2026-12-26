// C5 — AQUILA COLOURS: Aquila's look (oxblood, bronze, bone, banners) with the Colours features (flag = budget, balance, podium)
// One generator, two themes: DARK (C5) and LIGHT (C5L, the inverse palette). v3: banner logo, light theme, Codex UX fixes.
import {board,START,G,G2,pts,line,page} from './lib.mjs';
const FONTS='family=Cinzel:wght@700;900&family=Cormorant+Garamond:ital,wght@1,600&family=Inter:wght@400;500;600;700';
const NAME={Q:'queen',R:'rook',B:'bishop',N:'knight',P:'pawn'},COST={Q:9,R:5,B:3,N:3,P:1};
const QUEEN=[['Q',1],['R',2],['N',1],['P',8]],MINORS=[['R',2],['B',2],['N',2],['P',8]];
const BUDGET=30;
const ROM=['I','II','III','IV','V','VI','VII','VIII','IX','X'];

export const DARK={name:'C5',
 bodyBg:'radial-gradient(120% 55% at 30% 0%,#2E0C12 0%,#120708 70%)',bg:'#120708',tabBg:'#0C0405',
 text:'#EBE0CA',soft:'#D9CCB4',dim:'#B5A28C',ink:'#1A0A0B',
 acc:'#B98B4F',accText:'#E6C387',actBg:'#E6C387',actFg:'#1A0A0B',
 prim:'#8F1C2E',primFg:'#FCEFD6',primIn:'#E6C387',
 passBg:'#8F1C2E',passFg:'#F4EBD8',lockBg:'#2A1114',lockFg:'#B5A28C',
 toneW:{Q:'#F4EBD8',R:'#E0D3B8',B:'#CDBD9E',N:'#B9A785',P:'#9C8A6B',ink:'#1A0A0B'},
 toneB:{Q:'#A32238',R:'#8A1C2E',B:'#731726',N:'#5C121E',P:'#430D16',ink:'#F4EBD8'},
 hatch:'#5B4226',sqL:'#E2D6BE',sqD:'#8C3F45',frameBg:'#B98B4F',frameFg:'#1A0A0B',frameIn:'inset 0 0 0 1px #E6C387',
 hlFill:'#F3DFA9',upFill:'#E0D3B8',dnFill:'#8F1C2E',dnPat:'#E6C387',logoBg:'#8F1C2E',logoFg:'#E6C387',rodHi:'#E6C387',focus:'#E6C387'};
export const LIGHT={name:'C5L',
 bodyBg:'linear-gradient(#EBDDC2,#E2D2B3)',bg:'#E6D7BA',tabBg:'#DCCBAA',
 text:'#1A0A0B',soft:'#3A2A1E',dim:'#56422F',ink:'#1A0A0B',
 acc:'#8F1C2E',accText:'#7A1524',actBg:'#8F1C2E',actFg:'#FBF3E2',
 prim:'#5F3F1C',primFg:'#FBF3E2',primIn:'#D9B77E',
 passBg:'#5F3F1C',passFg:'#FBF3E2',lockBg:'#D2C09E',lockFg:'#4A3828',
 toneW:{Q:'#FCF8EE',R:'#F3EAD6',B:'#E8DBC0',N:'#D9C8A7',P:'#C4B08B',ink:'#1A0A0B'},
 toneB:{Q:'#7A5527',R:'#674621',B:'#54381B',N:'#412B15',P:'#2E1E0F',ink:'#FBF3E2'},
 hatch:'#B39A75',sqL:'#F5EDDB',sqD:'#B28C5C',frameBg:'#8F1C2E',frameFg:'#FBF3E2',frameIn:'inset 0 0 0 1px #C4788A',
 hlFill:'#F2C7BD',upFill:'#FCF8EE',dnFill:'#54381B',dnPat:'#E8DBC0',logoBg:'#8F1C2E',logoFg:'#FBF3E2',rodHi:'#C4788A',focus:'#7A1524'};

export const STEEL={name:'C5S',
 bodyBg:'linear-gradient(#1F242B,#15181C)',bg:'#1A1E23',tabBg:'#111418',
 text:'#E8ECF0',soft:'#CBD2D9',dim:'#A3ADB8',ink:'#111418',
 acc:'#9AA4AE',accText:'#D5DBE1',actBg:'#D5DBE1',actFg:'#111418',
 prim:'#8F1C2E',primFg:'#F7F1EA',primIn:'#D5DBE1',
 passBg:'#5C6670',passFg:'#FFFFFF',lockBg:'#262C34',lockFg:'#A3ADB8',
 toneW:{Q:'#F1F4F7',R:'#DCE2E8',B:'#C5CDD5',N:'#AEB8C2',P:'#929DA8',ink:'#111418'},
 toneB:{Q:'#66717D',R:'#57616C',B:'#49525C',N:'#3C444D',P:'#30373F',ink:'#FFFFFF'},
 hatch:'#4A525B',sqL:'#C9D0D7',sqD:'#5E6975',frameBg:'#9AA4AE',frameFg:'#111418',frameIn:'inset 0 0 0 1px #D5DBE1',
 hlFill:'#FFFFFF',upFill:'#DCE2E8',dnFill:'#49525C',dnPat:'#D5DBE1',logoBg:'#8F1C2E',logoFg:'#E8ECF0',rodHi:'#D5DBE1',focus:'#FFFFFF'};

// ---- metal variants: same tokens + a `metal` block of gradients (CSS only, no images) ----
const BRUSH='repeating-linear-gradient(90deg,rgba(255,255,255,.10) 0 1px,rgba(0,0,0,.05) 1px 2px,rgba(255,255,255,0) 2px 4px)';
const ENAMEL='linear-gradient(180deg,#BE364B 0%,#A2243A 47%,#86192A 53%,#961F31 100%)';
export const STEEL2={...STEEL,name:'C5S',
 toneW:{Q:'#FFFFFF',R:'#EDF1F4',B:'#D9DFE5',N:'#C3CCD4',P:'#A9B3BD',ink:'#111418'},
 toneB:{Q:'#4A5A70',R:'#3F4D61',B:'#354152',N:'#2B3644',P:'#222B37',ink:'#FFFFFF'},
 dnFill:'#354152',
 metal:{ground:'radial-gradient(85% 42% at 50% 46%,#303945 0%,rgba(48,57,69,0) 72%),linear-gradient(#1F242B,#15181C)',
  hair:'linear-gradient(90deg,#4F5861 0%,#F2F5F8 28%,#9AA4AE 55%,#DDE3E9 78%,#4F5861 100%)',
  rod:'linear-gradient(180deg,#F7F9FB 0%,#AEB8C2 40%,#5C6670 100%)',brushed:BRUSH,
  frame:'linear-gradient(135deg,#F4F6F8 0%,#C3CBD3 30%,#9FA9B3 55%,#D8DEE4 80%,#A7B1BB 100%)',
  active:'linear-gradient(180deg,#FFFFFF 0%,#DDE3E9 42%,#B4BDC7 100%)',
  passed:'linear-gradient(180deg,#687380 0%,#56606B 50%,#454D56 100%)',
  locked:'linear-gradient(180deg,#2E353E 0%,#20262D 100%)',
  enamel:ENAMEL,enamelFg:'#FFF8F0',
  plate:'linear-gradient(180deg,#323A43 0%,#22282F 100%)',
  rim:'linear-gradient(180deg,#F2F5F8 0%,#9AA4AE 45%,#59626C 100%)',
  tabBg:'linear-gradient(180deg,#2A3138 0%,#14181C 100%)',
  sheenW:'linear-gradient(180deg,rgba(255,255,255,.55) 0%,rgba(255,255,255,0) 40%,rgba(0,0,0,.16) 100%)',
  sheenB:'linear-gradient(180deg,rgba(255,255,255,.12) 0%,rgba(255,255,255,0) 45%,rgba(0,0,0,.25) 100%)',
  rimHi:'#E8ECF0',rimMid:'#9AA4AE',rimLo:'#3A424B'}};
export const DARK_METAL={...DARK,name:'C5_metal',
 metal:{ground:'radial-gradient(85% 42% at 50% 46%,#3A1118 0%,rgba(58,17,24,0) 72%),radial-gradient(120% 55% at 30% 0%,#2E0C12 0%,#120708 70%)',
  hair:'linear-gradient(90deg,#6E4B22 0%,#F6E2B5 28%,#B98B4F 55%,#E9CB92 78%,#6E4B22 100%)',
  rod:'linear-gradient(180deg,#F6E2B5 0%,#B98B4F 45%,#6E4B22 100%)',brushed:BRUSH,
  frame:'linear-gradient(135deg,#F6E2B5 0%,#D9B273 30%,#B98B4F 55%,#E9CB92 80%,#C39A5C 100%)',
  active:'linear-gradient(180deg,#FFF1CC 0%,#E6C387 45%,#C9A363 100%)',
  passed:'linear-gradient(180deg,#A82A3E 0%,#8F1C2E 50%,#741524 100%)',
  locked:'linear-gradient(180deg,#32161A 0%,#220D10 100%)',
  enamel:ENAMEL,enamelFg:'#FFF8F0',
  plate:'linear-gradient(180deg,#2C1317 0%,#190A0C 100%)',
  rim:'linear-gradient(180deg,#F6E2B5 0%,#B98B4F 45%,#6E4B22 100%)',
  tabBg:'linear-gradient(180deg,#220D10 0%,#0C0405 100%)',
  sheenW:'linear-gradient(180deg,rgba(255,255,255,.55) 0%,rgba(255,255,255,0) 40%,rgba(0,0,0,.16) 100%)',
  sheenB:'linear-gradient(180deg,rgba(255,255,255,.12) 0%,rgba(255,255,255,0) 45%,rgba(0,0,0,.25) 100%)',
  rimHi:'#F6E2B5',rimMid:'#B98B4F',rimLo:'#4A3014'}};

// ---- Metal v3: shinier, on all three themes (the default look). Higher-contrast polish, second reflection, crisper bevel. ----
const ENAMEL3='linear-gradient(180deg,#C63C52 0%,#B02A40 46%,#7E1626 50%,#8A1A2C 78%,#9E2236 100%)';
const CHROME='linear-gradient(105deg,rgba(255,255,255,0) 60%,rgba(255,255,255,.12) 69%,rgba(255,255,255,0) 78%)';
const SHEEN_W='linear-gradient(180deg,rgba(255,255,255,.5) 0%,rgba(255,255,255,0) 40%,rgba(0,0,0,.18) 100%)';
const SHEEN_B='linear-gradient(180deg,rgba(255,255,255,.08) 0%,rgba(255,255,255,0) 45%,rgba(0,0,0,.28) 100%)';
const DIAG_W='linear-gradient(115deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.5) 38%,rgba(255,255,255,0) 54%)';
const DIAG_B='linear-gradient(115deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.07) 38%,rgba(255,255,255,0) 54%)';
const STEEL_METAL3={v3:true,
  ground:'radial-gradient(85% 42% at 50% 46%,#343E4A 0%,rgba(52,62,74,0) 72%),linear-gradient(#1F242B,#15181C)',
  frame:'linear-gradient(135deg,#FFFFFF 0%,#C9D1D9 14%,#8C97A3 32%,#E9EEF2 48%,#FFFFFF 52%,#AEB8C2 66%,#8C97A3 82%,#D5DBE1 100%)',
  rim:'linear-gradient(180deg,#FFFFFF 0%,#B9C2CB 30%,#4A525B 55%,#9AA4AE 80%,#E8ECF0 100%)',
  hair:'linear-gradient(90deg,#3A424B 0%,#FFFFFF 22%,#9AA4AE 45%,#5C6670 60%,#E8ECF0 80%,#3A424B 100%)',
  rod:'linear-gradient(180deg,#FFFFFF 0%,#C9D1D9 25%,#6A7480 55%,#3F4750 75%,#8C97A3 100%)',brushed:BRUSH,
  active:'linear-gradient(180deg,#FFFFFF 0%,#F1F4F7 38%,#C3CBD3 52%,#D9DFE5 78%,#B4BDC7 100%)',
  passed:'linear-gradient(180deg,#6B7683 0%,#56606B 46%,#3E464F 50%,#4C555F 100%)',
  locked:'linear-gradient(180deg,#343C45 0%,#262C34 48%,#1B2026 52%,#22282F 100%)',
  plate:'linear-gradient(180deg,#353D46 0%,#2A3139 48%,#1C2127 52%,#262C33 100%)',
  enamel:ENAMEL3,enamelFg:'#FFF8F0',chrome:CHROME,
  tabBg:'linear-gradient(180deg,#303841 0%,#1A1F24 55%,#111418 100%)',
  sheenW:SHEEN_W,sheenB:SHEEN_B,diagW:DIAG_W,diagB:DIAG_B,
  bevelPlate:'inset 0 1px 0 rgba(255,255,255,.35),inset 0 -1px 0 rgba(0,0,0,.55),0 2px 5px rgba(0,0,0,.45)',
  bevelEnamel:'inset 0 1px 0 rgba(255,255,255,.55),inset 0 -2px 2px rgba(0,0,0,.35),0 3px 7px rgba(0,0,0,.5)',
  bevelActive:'inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(0,0,0,.4)',
  rimHi:'#FFFFFF',rimMid:'#9AA4AE',rimLo:'#2E353D'};
const BRONZE_METAL3={v3:true,
  ground:'radial-gradient(85% 42% at 50% 46%,#40131B 0%,rgba(64,19,27,0) 72%),radial-gradient(120% 55% at 30% 0%,#2E0C12 0%,#120708 70%)',
  frame:'linear-gradient(135deg,#FFF6DC 0%,#E2BF82 14%,#A87B40 32%,#F3DCA8 48%,#FFF6DC 52%,#C9A363 66%,#A87B40 82%,#E6C387 100%)',
  rim:'linear-gradient(180deg,#FFF6DC 0%,#D9B273 30%,#5F411D 55%,#B98B4F 80%,#F0D9A6 100%)',
  hair:'linear-gradient(90deg,#4A3014 0%,#FFF6DC 22%,#B98B4F 45%,#7A5527 60%,#F0D9A6 80%,#4A3014 100%)',
  rod:'linear-gradient(180deg,#FFF6DC 0%,#E2BF82 25%,#8A6231 55%,#5F411D 75%,#B98B4F 100%)',brushed:BRUSH,
  active:'linear-gradient(180deg,#FFFBEA 0%,#F6E2B5 38%,#D9B273 52%,#E9CB92 78%,#C9A363 100%)',
  passed:'linear-gradient(180deg,#B02A40 0%,#9A2136 46%,#6E1322 50%,#7A1727 100%)',
  locked:'linear-gradient(180deg,#3A191E 0%,#2A1114 48%,#1C0A0D 52%,#240E11 100%)',
  plate:'linear-gradient(180deg,#35161B 0%,#240F12 48%,#170809 52%,#1F0C0E 100%)',
  enamel:ENAMEL3,enamelFg:'#FFF8F0',chrome:CHROME,
  tabBg:'linear-gradient(180deg,#2A1014 0%,#14070A 55%,#0C0405 100%)',
  sheenW:SHEEN_W,sheenB:SHEEN_B,diagW:DIAG_W,diagB:DIAG_B,
  bevelPlate:'inset 0 1px 0 rgba(255,236,190,.3),inset 0 -1px 0 rgba(0,0,0,.6),0 2px 5px rgba(0,0,0,.5)',
  bevelEnamel:'inset 0 1px 0 rgba(255,255,255,.55),inset 0 -2px 2px rgba(0,0,0,.35),0 3px 7px rgba(0,0,0,.5)',
  bevelActive:'inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(74,48,20,.6)',
  rimHi:'#FFF6DC',rimMid:'#B98B4F',rimLo:'#3A2410'};
const BRASS_METAL3={v3:true,
  ground:'radial-gradient(85% 42% at 50% 46%,#F6ECD6 0%,rgba(246,236,214,0) 72%),linear-gradient(#EBDDC2,#E2D2B3)',
  frame:'linear-gradient(135deg,#FFF8E1 0%,#E8CB8C 14%,#B08442 32%,#F6E3B4 48%,#FFF8E1 52%,#D2AC68 66%,#B08442 82%,#EACD92 100%)',
  rim:'linear-gradient(180deg,#FFF8E1 0%,#DDB872 30%,#7A5527 55%,#C79A4E 80%,#F3DFAE 100%)',
  hair:'linear-gradient(90deg,#8A6231 0%,#FFF8E1 22%,#C79A4E 45%,#8A6231 60%,#F3DFAE 80%,#8A6231 100%)',
  rod:'linear-gradient(180deg,#FFF8E1 0%,#E8CB8C 25%,#9A7238 55%,#6E4B22 75%,#C79A4E 100%)',brushed:BRUSH,
  active:'linear-gradient(180deg,#FFF3CF 0%,#EBCB86 38%,#C79A4E 52%,#DDB872 78%,#B98B4F 100%)',
  passed:'linear-gradient(180deg,#8A6231 0%,#6E4B22 46%,#4A3014 50%,#5F411D 100%)',
  locked:'linear-gradient(180deg,#DCCBAA 0%,#CDBB98 48%,#BDA985 52%,#C8B592 100%)',
  plate:'linear-gradient(180deg,#FFFBF0 0%,#F3EAD6 48%,#E4D6BA 52%,#EDE1C8 100%)',
  enamel:ENAMEL3,enamelFg:'#FFF8F0',chrome:CHROME,
  tabBg:'linear-gradient(180deg,#EFE3CB 0%,#DCCBAA 60%,#D2C09E 100%)',
  sheenW:SHEEN_W,sheenB:SHEEN_B,diagW:DIAG_W,diagB:'linear-gradient(115deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.1) 38%,rgba(255,255,255,0) 54%)',
  bevelPlate:'inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(74,48,20,.3),0 2px 5px rgba(74,48,20,.28)',
  bevelEnamel:'inset 0 1px 0 rgba(255,255,255,.55),inset 0 -2px 2px rgba(0,0,0,.35),0 3px 7px rgba(74,48,20,.4)',
  bevelActive:'inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(74,48,20,.5)',
  rimHi:'#FFF8E1',rimMid:'#B08442',rimLo:'#6E4B22'};
export const DARK_M3={...DARK,name:'metal3-dark',metal:BRONZE_METAL3};
export const STEEL_M3={...STEEL2,name:'metal3-steel',metal:STEEL_METAL3};
// Light: brass takes the frame and active roles, oxblood enamel is the primary; flat fallbacks updated to match
export const LIGHT_M3={...LIGHT,name:'metal3-light',metal:BRASS_METAL3,
 actBg:'#DDB872',actFg:'#1A0A0B',prim:'#8F1C2E',primFg:'#FFF8F0',primIn:'#DDB872',passBg:'#6E4B22',
 frameBg:'#C79A4E',frameFg:'#1A0A0B',frameIn:'inset 0 0 0 1px #FFF8E1',rodHi:'#FFF8E1',
 toneB:{Q:'#6E4C22',R:'#5F411D',B:'#503618',N:'#412B15',P:'#2E1E0F',ink:'#FBF3E2'}};

// ---- Metal v4: gold is the constant brand element (wordmark, logo rod/cap/outline, rims, keylines, active states) ----
export const GOLD={
  fill:'linear-gradient(180deg,#FFF9DC 0%,#F6DC7E 38%,#D8AE34 52%,#EBC95A 78%,#C99A1E 100%)',
  rim:'linear-gradient(180deg,#FFF8D6 0%,#F2CE5A 30%,#8A6608 55%,#D4A82A 80%,#FBE89A 100%)',
  hair:'linear-gradient(90deg,#7A5A08 0%,#FFF8D6 22%,#E0B93A 45%,#9A7410 60%,#FBE89A 80%,#7A5A08 100%)',
  rod:'linear-gradient(180deg,#FFFBE6 0%,#F2CE5A 25%,#B08A18 55%,#7A5A08 75%,#D4A82A 100%)',
  text:'linear-gradient(180deg,#FFF6C9 0%,#F4D15E 38%,#C8981C 52%,#E9C24A 70%,#B8860F 100%)',
  frame:'linear-gradient(135deg,#FFF8D6 0%,#EBCB6E 14%,#B08A24 32%,#F6DE8A 48%,#FFF8D6 52%,#D4AE44 66%,#B08A24 82%,#E9C860 100%)',
  line:'#E7C24E',hi:'#FFF8D6',lo:'#6E5208',onBanner:'#FFE9A6',ink:'#1A0A0B'};
const GOLD_METAL={frame:GOLD.frame,rim:GOLD.rim,hair:GOLD.hair,rod:GOLD.rod,active:GOLD.fill,rimHi:GOLD.hi,rimMid:'#C9A23A',rimLo:GOLD.lo};
export const DARK_M4={...DARK,name:'metal4-dark',gold:GOLD,goldSwitch:true,wordChess:'#EBE0CA',
 acc:'#C9A24A',accText:'#F0D27A',actBg:'#F0D27A',primIn:'#E7C24E',frameBg:'#C9A24A',frameIn:'inset 0 0 0 1px #FFF8D6',rodHi:'#FFF8D6',logoFg:GOLD.onBanner,dnPat:'#F0D27A',hlFill:'#F8E7A6',focus:'#F0D27A',
 metal:{...BRONZE_METAL3,...GOLD_METAL,bevelActive:'inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(110,82,8,.6)'}};
export const LIGHT_M4={...LIGHT_M3,name:'metal4-light',gold:GOLD,goldSwitch:true,goldStroke:'0.7px #7A5A08',wordChess:'#7A1524',
 actBg:'#E7C24E',primIn:'#E7C24E',frameBg:'#D4A82A',frameIn:'inset 0 0 0 1px #FFF8D6',rodHi:'#FFF8D6',logoFg:GOLD.onBanner,
 metal:{...BRASS_METAL3,...GOLD_METAL,rimLo:'#7A5A08',bevelActive:'inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(110,82,8,.5)'}};
export const STEEL_M4={...STEEL_M3,name:'metal4-steel',gold:GOLD,goldSwitch:false,wordChess:'#D5DBE1',logoFg:GOLD.onBanner,metal:{...STEEL_METAL3}};

// ---- New vivid themes (Metal v4 system, same brand constants: gold wordmark, oxblood banner logo, gold keylines) ----
export const NEON_M4={name:'new-neon',gold:GOLD,goldSwitch:false,wordChess:'#F1EEFF',
 bodyBg:'linear-gradient(#150B3A,#0B0620)',bg:'#110A2E',tabBg:'#0A0520',
 text:'#F1EEFF',soft:'#D5CFFA',dim:'#B3ABDD',ink:'#0B0620',
 acc:'#22D3EE',accText:'#67E8F9',actBg:'#22D3EE',actFg:'#0B0620',
 prim:'#A21CAF',primFg:'#FFFFFF',primIn:'#E7C24E',passBg:'#5546D0',passFg:'#FFFFFF',lockBg:'#231A52',lockFg:'#B3ABDD',
 toneW:{Q:'#FFFFFF',R:'#E9E5FF',B:'#D2CBFA',N:'#B9B0EE',P:'#9D93DD',ink:'#0B0620'},
 toneB:{Q:'#5B3FD0',R:'#4B33B4',B:'#3D2996',N:'#2F2078',P:'#22175C',ink:'#FFFFFF'},
 hatch:'#3A2E86',sqL:'#D9D4F5',sqD:'#5A4BB5',frameBg:'#67E8F9',frameFg:'#0B0620',frameIn:'inset 0 0 0 1px #E6FBFF',
 hlFill:'#FFFFFF',upFill:'#E9E5FF',dnFill:'#4B33B4',dnPat:'#67E8F9',logoBg:'#8F1C2E',logoFg:GOLD.onBanner,rodHi:'#E6FBFF',focus:'#67E8F9',
 metal:{...STEEL_METAL3,
  ground:'radial-gradient(85% 42% at 50% 46%,#2A1B66 0%,rgba(42,27,102,0) 72%),linear-gradient(#150B3A,#0B0620)',
  frame:'linear-gradient(135deg,#FFFFFF 0%,#BFE9F5 14%,#6FA8C8 32%,#E6F8FF 48%,#FFFFFF 52%,#9FD3EA 66%,#6FA8C8 82%,#C9EEF9 100%)',
  rim:'linear-gradient(180deg,#E6FBFF 0%,#67E8F9 30%,#0E7490 55%,#22D3EE 80%,#CFFAFE 100%)',
  hair:'linear-gradient(90deg,#0E7490 0%,#E6FBFF 20%,#22D3EE 42%,#C026D3 72%,#701A75 100%)',
  rod:'linear-gradient(180deg,#E6FBFF 0%,#67E8F9 25%,#0891B2 55%,#155E75 75%,#22D3EE 100%)',
  active:'linear-gradient(180deg,#FFFFFF 0%,#CFFAFE 38%,#67E8F9 52%,#A5F3FC 78%,#22D3EE 100%)',
  passed:'linear-gradient(180deg,#6D5BEA 0%,#5546D0 46%,#3B2FA6 50%,#4638B8 100%)',
  locked:'linear-gradient(180deg,#2A1F63 0%,#231A52 48%,#18113D 52%,#1D1548 100%)',
  plate:'linear-gradient(180deg,#2C2070 0%,#22185A 48%,#150E3C 52%,#1B1348 100%)',
  enamel:'linear-gradient(180deg,#C93BD6 0%,#A21CAF 46%,#7A1385 50%,#86198F 78%,#9D1FAA 100%)',enamelFg:'#FFFFFF',
  tabBg:'linear-gradient(180deg,#1E1552 0%,#0F0930 55%,#0A0520 100%)',
  bevelPlate:'inset 0 1px 0 rgba(255,255,255,.3),inset 0 -1px 0 rgba(0,0,0,.55),0 2px 5px rgba(0,0,0,.45),0 0 12px rgba(34,211,238,.22)',
  bevelEnamel:'inset 0 1px 0 rgba(255,255,255,.55),inset 0 -2px 2px rgba(0,0,0,.35),0 3px 7px rgba(0,0,0,.5),0 0 20px rgba(192,38,211,.6)',
  bevelActive:'inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(8,60,80,.5)',
  rimHi:'#E6FBFF',rimMid:'#22D3EE',rimLo:'#155E75'}};
export const EMERALD_M4={name:'new-emerald',gold:GOLD,goldSwitch:true,wordChess:'#ECF7F1',
 bodyBg:'linear-gradient(#06281F,#031510)',bg:'#052018',tabBg:'#02110D',
 text:'#ECF7F1',soft:'#CFE8DC',dim:'#A3C9B8',ink:'#03130E',
 acc:'#C9A24A',accText:'#F0D27A',actBg:'#F0D27A',actFg:'#03130E',
 prim:'#0B7A56',primFg:'#FFFFFF',primIn:'#E7C24E',passBg:'#0B6A4E',passFg:'#FFFFFF',lockBg:'#0B3329',lockFg:'#A3C9B8',
 toneW:{Q:'#FFFFFF',R:'#E8F5EE',B:'#D0E9DC',N:'#B5D9C7',P:'#97C6B0',ink:'#03130E'},
 toneB:{Q:'#0B6349',R:'#09543E',B:'#074633',N:'#053829',P:'#042B1F',ink:'#FFFFFF'},
 hatch:'#1C5A47',sqL:'#DCEBE2',sqD:'#2F7D62',frameBg:'#C9A24A',frameFg:'#1A0A0B',frameIn:'inset 0 0 0 1px #FFF8D6',
 hlFill:'#F8E7A6',upFill:'#E8F5EE',dnFill:'#0B6349',dnPat:'#F0D27A',logoBg:'#8F1C2E',logoFg:GOLD.onBanner,rodHi:'#FFF8D6',focus:'#F0D27A',
 metal:{...BRONZE_METAL3,...GOLD_METAL,
  ground:'radial-gradient(85% 42% at 50% 46%,#0F4A3A 0%,rgba(15,74,58,0) 72%),linear-gradient(#06281F,#031510)',
  passed:'linear-gradient(180deg,#0F8060 0%,#0B6A4E 46%,#064532 50%,#08543D 100%)',
  locked:'linear-gradient(180deg,#0E3D30 0%,#0B3329 48%,#06231A 52%,#082A20 100%)',
  plate:'linear-gradient(180deg,#0E3D30 0%,#0A2E24 48%,#051C15 52%,#082519 100%)',
  enamel:'linear-gradient(180deg,#17976D 0%,#0B7A56 46%,#054A34 50%,#075A40 78%,#0A6B4C 100%)',enamelFg:'#FFFFFF',
  tabBg:'linear-gradient(180deg,#0B3327 0%,#041A13 55%,#02110D 100%)',
  bevelPlate:'inset 0 1px 0 rgba(255,236,190,.3),inset 0 -1px 0 rgba(0,0,0,.6),0 2px 5px rgba(0,0,0,.5)',
  bevelEnamel:'inset 0 1px 0 rgba(255,255,255,.55),inset 0 -2px 2px rgba(0,0,0,.35),0 3px 7px rgba(0,0,0,.5),0 0 16px rgba(23,151,109,.45)',
  bevelActive:'inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(110,82,8,.6)'}};
export const ICE_M4={name:'new-ice',gold:GOLD,goldSwitch:true,goldStroke:'0.7px #7A5A08',wordChess:'#0B4494',
 bodyBg:'linear-gradient(#EAF3FB,#D6E6F4)',bg:'#E2EEF8',tabBg:'#CFE0F0',
 text:'#0B1B2E',soft:'#1F3550',dim:'#3F5876',ink:'#0B1B2E',
 acc:'#2A7FD4',accText:'#0B5CAD',actBg:'#E7C24E',actFg:'#0B1B2E',
 prim:'#1668D0',primFg:'#FFFFFF',primIn:'#E7C24E',passBg:'#1759B0',passFg:'#FFFFFF',lockBg:'#C4D6E8',lockFg:'#2F4763',
 toneW:{Q:'#FFFFFF',R:'#F1F7FC',B:'#E0ECF7',N:'#CCDDEE',P:'#B3CAE0',ink:'#0B1B2E'},
 toneB:{Q:'#1E4F8C',R:'#1A4379',B:'#153766',N:'#112C53',P:'#0C2140',ink:'#FFFFFF'},
 hatch:'#A9C0D8',sqL:'#F2F7FC',sqD:'#8FB2D6',frameBg:'#AEB8C2',frameFg:'#0B1B2E',frameIn:'inset 0 0 0 1px #FFFFFF',
 hlFill:'#FFE9A6',upFill:'#FFFFFF',dnFill:'#153766',dnPat:'#CFE3F7',logoBg:'#8F1C2E',logoFg:GOLD.onBanner,rodHi:'#FFFFFF',focus:'#0B5CAD',
 metal:{...STEEL_METAL3,active:GOLD.fill,
  ground:'radial-gradient(85% 42% at 50% 46%,#FFFFFF 0%,rgba(255,255,255,0) 72%),linear-gradient(#EAF3FB,#D6E6F4)',
  hair:'linear-gradient(90deg,#6B8BAE 0%,#FFFFFF 22%,#9DB7D3 45%,#5C7FA6 60%,#E6F0FA 80%,#6B8BAE 100%)',
  passed:'linear-gradient(180deg,#1F6FCB 0%,#1759B0 46%,#0C3C7E 50%,#104894 100%)',
  locked:'linear-gradient(180deg,#D3E2F0 0%,#C4D6E8 48%,#B2C7DC 52%,#BDD0E3 100%)',
  plate:'linear-gradient(180deg,#FFFFFF 0%,#F1F7FC 48%,#DCE9F5 52%,#E7F0F9 100%)',
  enamel:'linear-gradient(180deg,#2D8CF0 0%,#1668D0 46%,#0B4494 50%,#0E52AE 78%,#1260C4 100%)',enamelFg:'#FFFFFF',
  tabBg:'linear-gradient(180deg,#EAF3FB 0%,#D6E6F4 60%,#C9DCEE 100%)',
  diagB:'linear-gradient(115deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.1) 38%,rgba(255,255,255,0) 54%)',
  bevelPlate:'inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(20,50,90,.3),0 2px 5px rgba(20,50,90,.25)',
  bevelEnamel:'inset 0 1px 0 rgba(255,255,255,.6),inset 0 -2px 2px rgba(0,0,0,.3),0 3px 7px rgba(20,50,90,.4)',
  bevelActive:'inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(110,82,8,.5)',
  rimHi:'#FFFFFF',rimMid:'#7FA3C8',rimLo:'#3F5F85'}};

// ---- Light modern themes (Metal v4 system; brand constants unchanged) ----
const LIGHT_COMMON={gold:GOLD,goldSwitch:true,goldStroke:'0.7px #7A5A08',actBg:'#E7C24E',primFg:'#FFFFFF',primIn:'#E7C24E',passFg:'#FFFFFF',hlFill:'#FFE9A6',upFill:'#FFFFFF',logoBg:'#8F1C2E',logoFg:GOLD.onBanner,rodHi:'#FFFFFF'};
const SILVER_LIGHT={...STEEL_METAL3,active:GOLD.fill,rimHi:'#FFFFFF',rimMid:'#9AA4AE',rimLo:'#5C6670',bevelActive:'inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(110,82,8,.5)',
  diagB:'linear-gradient(115deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.1) 38%,rgba(255,255,255,0) 54%)'};
export const BLOSSOM_M4={...LIGHT_COMMON,name:'new2-blossom',wordChess:'#7A1F52',
 bodyBg:'linear-gradient(#FDF1F4,#F8E1E8)',bg:'#FBE9EE',tabBg:'#F3D5DE',
 text:'#2A1020',soft:'#4A2138',dim:'#6B4458',ink:'#2A1020',actFg:'#2A1020',
 acc:'#8E2A62',accText:'#7A1F52',prim:'#8E2A62',passBg:'#8E2A62',lockBg:'#EBC9D4',lockFg:'#5A3248',
 toneW:{Q:'#FFFFFF',R:'#FDF1F5',B:'#F8E2EA',N:'#F0CFDB',P:'#E3B6C7',ink:'#2A1020'},
 toneB:{Q:'#7A2456',R:'#6A1E4B',B:'#5A1940',N:'#4A1435',P:'#3A0F2A',ink:'#FFFFFF'},
 hatch:'#E0B3C4',sqL:'#FBEFF3',sqD:'#CF8FA8',frameBg:'#D4A82A',frameFg:'#1A0A0B',frameIn:'inset 0 0 0 1px #FFF8D6',dnFill:'#5A1940',dnPat:'#F0CFDB',focus:'#7A1F52',
 metal:{...BRASS_METAL3,...GOLD_METAL,rimLo:'#7A5A08',
  ground:'radial-gradient(85% 42% at 50% 46%,#FFFFFF 0%,rgba(255,255,255,0) 72%),linear-gradient(#FDF1F4,#F8E1E8)',
  passed:'linear-gradient(180deg,#A63C74 0%,#8E2A62 46%,#641A44 50%,#72204E 100%)',
  locked:'linear-gradient(180deg,#F3D9E1 0%,#EBC9D4 48%,#DDB5C3 52%,#E5C0CC 100%)',
  plate:'linear-gradient(180deg,#FFFFFF 0%,#FDF3F6 48%,#F5DFE7 52%,#F9E8EE 100%)',
  enamel:'linear-gradient(180deg,#B8457F 0%,#8E2A62 46%,#641A44 50%,#72204E 78%,#84275B 100%)',enamelFg:'#FFFFFF',
  tabBg:'linear-gradient(180deg,#FDF1F4 0%,#F8E1E8 60%,#F1D2DC 100%)',
  bevelPlate:'inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(90,25,64,.25),0 2px 5px rgba(90,25,64,.2)',
  bevelEnamel:'inset 0 1px 0 rgba(255,255,255,.6),inset 0 -2px 2px rgba(0,0,0,.3),0 3px 7px rgba(90,25,64,.35)',
  bevelActive:'inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(110,82,8,.5)'}};
export const MINT_M4={...LIGHT_COMMON,name:'new2-mint',wordChess:'#09625C',
 bodyBg:'linear-gradient(#F1FAF6,#DDF0E8)',bg:'#E8F5EF',tabBg:'#D2E9DF',
 text:'#12201C',soft:'#243832',dim:'#42584F',ink:'#12201C',actFg:'#12201C',
 acc:'#0F8F85',accText:'#09625C',prim:'#0B7A72',passBg:'#38463F',lockBg:'#CBE2D8',lockFg:'#2F463D',
 toneW:{Q:'#FFFFFF',R:'#F2FAF6',B:'#E2F2EA',N:'#CFE6DB',P:'#B6D6C8',ink:'#12201C'},
 toneB:{Q:'#23544F',R:'#1E4844',B:'#193C39',N:'#14302E',P:'#0F2523',ink:'#FFFFFF'},
 hatch:'#A9CFC2',sqL:'#F3FAF6',sqD:'#7FB8A8',frameBg:'#AEB8C2',frameFg:'#12201C',frameIn:'inset 0 0 0 1px #FFFFFF',dnFill:'#193C39',dnPat:'#CFE6DB',focus:'#09625C',
 metal:{...SILVER_LIGHT,
  ground:'radial-gradient(85% 42% at 50% 46%,#FFFFFF 0%,rgba(255,255,255,0) 72%),linear-gradient(#F1FAF6,#DDF0E8)',
  hair:'linear-gradient(90deg,#6FA79C 0%,#FFFFFF 22%,#9CCBC1 45%,#5E988D 60%,#E6F5F0 80%,#6FA79C 100%)',
  passed:'linear-gradient(180deg,#4A5A55 0%,#38463F 46%,#222D29 50%,#2C3833 100%)',
  locked:'linear-gradient(180deg,#D9ECE4 0%,#CBE2D8 48%,#B9D4C8 52%,#C3DBD0 100%)',
  plate:'linear-gradient(180deg,#FFFFFF 0%,#F4FBF8 48%,#E0F1EA 52%,#EAF6F1 100%)',
  enamel:'linear-gradient(180deg,#149E93 0%,#0B7A72 46%,#054E49 50%,#075C56 78%,#0A6C65 100%)',enamelFg:'#FFFFFF',
  tabBg:'linear-gradient(180deg,#F1FAF6 0%,#DDF0E8 60%,#CFE6DC 100%)',
  bevelPlate:'inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(20,60,55,.28),0 2px 5px rgba(20,60,55,.22)',
  bevelEnamel:'inset 0 1px 0 rgba(255,255,255,.6),inset 0 -2px 2px rgba(0,0,0,.3),0 3px 7px rgba(20,60,55,.38)'}};
export const LILAC_M4={...LIGHT_COMMON,name:'new2-lilac',wordChess:'#5B2FC0',
 bodyBg:'linear-gradient(#F7F3FE,#E9E1FA)',bg:'#F0EAFC',tabBg:'#DFD4F6',
 text:'#1C1433',soft:'#30264F',dim:'#51467A',ink:'#1C1433',actFg:'#1C1433',
 acc:'#7C4DDB',accText:'#5B2FC0',prim:'#6D3FDB',passBg:'#5F35C4',lockBg:'#DACEF2',lockFg:'#40356A',
 toneW:{Q:'#FFFFFF',R:'#F6F2FE',B:'#E8DFFA',N:'#D6C9F3',P:'#BEADE8',ink:'#1C1433'},
 toneB:{Q:'#4A2A9E',R:'#40248A',B:'#361E76',N:'#2C1862',P:'#22124E',ink:'#FFFFFF'},
 hatch:'#C4B5EA',sqL:'#F5F1FD',sqD:'#A590DC',frameBg:'#AEB8C2',frameFg:'#1C1433',frameIn:'inset 0 0 0 1px #FFFFFF',dnFill:'#361E76',dnPat:'#D6C9F3',focus:'#5B2FC0',
 metal:{...SILVER_LIGHT,
  ground:'radial-gradient(85% 42% at 50% 46%,#FFFFFF 0%,rgba(255,255,255,0) 72%),linear-gradient(#F7F3FE,#E9E1FA)',
  hair:'linear-gradient(90deg,#8A76C8 0%,#FFFFFF 22%,#B6A6E6 45%,#7A64BE 60%,#EEE8FC 80%,#8A76C8 100%)',
  passed:'linear-gradient(180deg,#7446DC 0%,#5F35C4 46%,#40208F 50%,#4B28A4 100%)',
  locked:'linear-gradient(180deg,#E6DCF8 0%,#DACEF2 48%,#C9BAE8 52%,#D2C4EE 100%)',
  plate:'linear-gradient(180deg,#FFFFFF 0%,#F8F5FE 48%,#E9E1FA 52%,#F0EAFC 100%)',
  enamel:'linear-gradient(180deg,#8B5CF0 0%,#6D3FDB 46%,#4A22A8 50%,#552AB8 78%,#6234CC 100%)',enamelFg:'#FFFFFF',
  tabBg:'linear-gradient(180deg,#F7F3FE 0%,#E9E1FA 60%,#DCD0F5 100%)',
  bevelPlate:'inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(50,30,110,.28),0 2px 5px rgba(50,30,110,.22)',
  bevelEnamel:'inset 0 1px 0 rgba(255,255,255,.6),inset 0 -2px 2px rgba(0,0,0,.3),0 3px 7px rgba(50,30,110,.4)'}};

export function make(T){
const tone=s=>s==='w'?T.toneW:T.toneB;
// stripe = points; each stripe carries "count + glyph" so one icon never stands for two pieces
const flag=(side,comp,w,cls='')=>`<div class="flag f${side} ${cls}">${comp.map(([k,n])=>{const px=COST[k]*n/BUDGET*w;return `<i style="width:${(COST[k]*n/BUDGET*100).toFixed(3)}%;background-color:${tone(side)[k]};color:${tone(side).ink}">${px>=30?`<b>${n}</b><span class="pc" style="font-size:16px">${G[k]}</span>`:`<span class="pc" style="font-size:${Math.max(10,Math.min(16,Math.floor(px-4)))}px">${G[k]}</span>`}</i>`;}).join('')}</div>`;
const legend=(side,comp)=>`<ul class="lg">${comp.map(([k,n])=>`<li><s style="background:${tone(side)[k]};color:${tone(side).ink}"><span class="pc">${G[k]}</span></s>${n} ${NAME[k]}${n>1?'s':''} · ${COST[k]*n} pts</li>`).join('')}</ul>`;
const LOGO=`<div class="logo"><span class="pc">${G.N}</span><b>L</b></div>`;
const LOGO_S=(st='')=>`<div class="logo sm" style="${st}"><span class="pc">${G.N}</span><b>L</b></div>`;
const CSS=`
:root{--bg:${T.bg};--acc:${T.acc};--at:${T.accText};--text:${T.text};--dim:${T.dim};--ink:${T.ink};--prim:${T.prim}}
body{background:${T.bodyBg};color:var(--text);font-family:Inter,sans-serif;font-size:14px;font-weight:500;line-height:18px}
.C{font-family:Cinzel,serif;font-weight:900}.S{font-family:"Cormorant Garamond",serif;font-style:italic;font-weight:600}
.lab{font-weight:600;color:var(--at)}.dim{color:var(--dim)}
.hair{height:1px;background:var(--acc);opacity:.6}
.flag{display:flex;width:100%;height:100%;background:repeating-linear-gradient(135deg,${T.hatch} 0 1.5px,transparent 1.5px 7px);box-shadow:0 0 0 1px var(--acc)}
.flag i{font-style:normal;display:flex;align-items:center;justify-content:center;gap:2px;min-width:0;position:relative}
.flag i+i{box-shadow:inset 1px 0 0 var(--acc)}
.flag .pc{color:inherit}.flag b{font-weight:700;font-size:14px}
.flag.ban{clip-path:polygon(0 0,100% 0,100% 100%,50% calc(100% - 14px),0 100%);box-shadow:none}
.flag.ban i{align-items:flex-start;padding-top:10px}
.rod{height:5px;background:var(--acc);box-shadow:inset 0 1px 0 ${T.rodHi}}
.logo{position:absolute;right:20px;top:0;width:70px;height:128px;background:${T.logoBg};color:${T.logoFg};clip-path:polygon(0 0,100% 0,100% 100%,50% calc(100% - 18px),0 100%);display:flex;flex-direction:column;align-items:center;padding-top:18px}
.logo:before{content:"";position:absolute;inset:0 5px 0 5px;border-left:1px solid ${T.logoFg};border-right:1px solid ${T.logoFg};opacity:.5}
.logo .pc{font-size:40px}.logo b{font-family:Cinzel;font-weight:900;font-size:30px;line-height:30px;margin-top:6px}
.logo.sm{width:34px;height:58px;clip-path:polygon(0 0,100% 0,100% 100%,50% calc(100% - 8px),0 100%);padding-top:6px}
.logo.sm:before{inset:0 3px}.logo.sm .pc{font-size:19px}.logo.sm b{font-size:16px;line-height:18px;margin-top:1px}
.lg{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:0 10px}
.lg li{display:flex;align-items:center;gap:7px;white-space:nowrap}.lg s{width:15px;height:15px;flex:none;display:flex;align-items:center;justify-content:center;text-decoration:none;box-shadow:0 0 0 1px var(--acc)}
.lg s .pc{font-size:12px}
.tabs{position:absolute;left:0;right:0;bottom:0;height:62px;display:grid;grid-template-columns:repeat(4,1fr);background:${T.tabBg};border-top:1px solid var(--acc)}
.tabs a{display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;color:var(--dim);font-weight:400}
.tabs a b{font-weight:700;color:var(--text)}
.tabs a.on b{color:var(--at)}.tabs a.on:before{content:"";position:absolute;top:-5px;left:50%;width:9px;height:9px;margin-left:-4.5px;background:var(--at);transform:rotate(45deg)}
.pw{color:#FCF6E8;text-shadow:0 1px 0 #2a1208,0 -1px 0 #2a1208,1px 0 0 #2a1208,-1px 0 0 #2a1208}
.pb{color:#170A0A;text-shadow:0 1px 0 rgba(244,235,216,.75),0 -1px 0 rgba(244,235,216,.5),1px 0 0 rgba(244,235,216,.5),-1px 0 0 rgba(244,235,216,.5)}
.sq.l{background:${T.sqL}}.sq.d{background:${T.sqD}}
.btn{display:flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 14px;font-weight:700;font-size:15px;color:var(--at);box-shadow:inset 0 0 0 1px var(--acc);white-space:nowrap}
.btn.p{height:52px;justify-content:space-between;padding:0 18px;font-size:16px;color:${T.primFg};background:var(--prim);box-shadow:inset 0 0 0 1px ${T.primIn},inset 0 0 0 4px var(--prim),inset 0 0 0 5px ${T.primIn}80}
.btn.p.s{height:44px;font-size:15px;padding:0 14px;justify-content:center}
.btn .pc{font-size:17px}
.seg{display:grid;grid-template-columns:1fr 1fr;height:44px;box-shadow:inset 0 0 0 1px var(--acc)}
.seg a{display:flex;align-items:center;justify-content:center;gap:8px;font-weight:600;font-size:15px;color:var(--dim)}
.seg a.on{background:${T.actBg};color:${T.actFg};font-weight:700}
`;
const M=T.metal;
const MCSS=!M?'':`
body{background:${M.ground}}
.hair{height:2px;opacity:1;background:${M.hair}}
.rod{height:6px;background:${M.brushed},${M.rod};box-shadow:0 2px 3px rgba(0,0,0,.5)}
.flag{box-shadow:0 0 0 1px ${M.rimMid},0 2px 4px rgba(0,0,0,.4)}
.flag.ban{box-shadow:none}
.flag.fw i{background-image:${M.sheenW}}.flag.fb i{background-image:${M.sheenB}}
.flag i+i{box-shadow:inset 1px 0 0 ${M.rimHi},inset 2px 0 0 rgba(0,0,0,${M.v3?.4:.28})}
${M.v3?`.flag{position:relative}.flag i>*{position:relative;z-index:2}.flag.fw:after,.flag.fb:after{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:${M.diagW}}.flag.fb:after{background:${M.diagB}}`:''}
.logo{background:${M.rod} top/100% 7px no-repeat,linear-gradient(90deg,rgba(0,0,0,.28),rgba(0,0,0,0) 28%,rgba(255,255,255,.12) 50%,rgba(0,0,0,0) 72%,rgba(0,0,0,.28)),${T.logoBg}}
.tabs{background:${M.tabBg};border-top:0}
.tabs:after{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:${M.brushed},${M.hair}}
.tabs a.on:before{top:-3px;background:${M.active};box-shadow:0 0 0 1px ${M.rimLo}}
.btn{border:1.5px solid transparent;background:${M.plate} padding-box,${M.rim} border-box;box-shadow:${M.bevelPlate||'inset 0 1px 0 rgba(255,255,255,.16),inset 0 -1px 0 rgba(0,0,0,.4)'}}
.btn.p{border-width:2px;color:${M.enamelFg};background:${M.chrome?M.chrome+' padding-box,':''}${M.enamel} padding-box,${M.rim} border-box;box-shadow:${M.bevelEnamel||'inset 0 1px 0 rgba(255,255,255,.45),inset 0 -2px 2px rgba(0,0,0,.28),0 2px 6px rgba(0,0,0,.45)'}}
.seg{border:1.5px solid transparent;background:${M.plate} padding-box,${M.rim} border-box;box-shadow:${M.v3?M.bevelPlate.split(',').pop():'none'}}
.seg a.on{background:${M.active};box-shadow:${M.bevelActive||'inset 0 1px 0 #fff,inset 0 -1px 0 rgba(0,0,0,.35)'}}
.stds i{background:linear-gradient(rgba(255,255,255,.22),rgba(255,255,255,.22)) top/100% 1px no-repeat,${M.locked}}
.stds i.f{background:linear-gradient(rgba(255,255,255,.5),rgba(255,255,255,.5)) top/100% 1px no-repeat,${M.passed}}
.stds i.c{background:linear-gradient(#fff,#fff) top/100% 1px no-repeat,${M.active}}
.less i.f{background:${M.passed}}.less i.c{background:${M.active}}
.bw{background:${M.brushed},${M.frame};box-shadow:inset 0 1px 0 rgba(255,255,255,.9),inset 0 -1px 0 ${M.rimLo},0 0 0 1px ${M.rimLo},0 8px 22px rgba(0,0,0,.5)}
.bw .bd{box-shadow:0 0 0 1px ${M.rimLo}}
.ch{background-image:${M.sheenW};box-shadow:0 0 0 1px ${M.rimMid},inset 0 1px 0 rgba(255,255,255,.8)}
.duel .vs{${M.v3?`border:1.5px solid transparent;background:${M.plate} padding-box,${M.rim} border-box;box-shadow:0 2px 4px rgba(0,0,0,.4)`:`background:${M.plate};box-shadow:0 0 0 1.5px ${M.rimMid}`}}
${M.v3?`.rod{height:7px}.tabs:after{height:4px}.ch{box-shadow:0 0 0 1px ${M.rimMid},inset 0 1px 0 #fff,inset 0 -1px 0 rgba(0,0,0,.25),0 2px 4px rgba(0,0,0,.3)}`:''}
`;
const Gd=T.gold;
const GCSS=!Gd?'':`
h1 .g{background:${Gd.text};-webkit-background-clip:text;background-clip:text;color:transparent;${T.goldStroke?`-webkit-text-stroke:${T.goldStroke};`:''}}
h1 .c{color:${T.wordChess}}
.logo{background:${Gd.rod} top/100% 7px no-repeat,${Gd.line}}
.logo:before{inset:7px 2px 3px 2px;border:0;opacity:1;clip-path:polygon(0 0,100% 0,100% 100%,50% calc(100% - 17px),0 100%);background:linear-gradient(90deg,rgba(0,0,0,.28),rgba(0,0,0,0) 28%,rgba(255,255,255,.12) 50%,rgba(0,0,0,0) 72%,rgba(0,0,0,.28)),${T.logoBg}}
.logo>*{position:relative;z-index:1}
.logo.sm:before{inset:5px 1.5px 2px 1.5px;clip-path:polygon(0 0,100% 0,100% 100%,50% calc(100% - 7.5px),0 100%)}
.logo.sm{background:${Gd.rod} top/100% 5px no-repeat,${Gd.line}}
.btn.p{background:${M.chrome} padding-box,${M.enamel} padding-box,${Gd.rim} border-box}
.bw .bd{box-shadow:0 0 0 1px ${Gd.line},0 0 0 2px ${Gd.lo}}
.stds i.c{color:${Gd.ink};background:linear-gradient(#fff,#fff) top/100% 1px no-repeat,${Gd.fill}}
.less i.c{background:${Gd.fill}}
.tabs a.on:before{background:${Gd.fill};box-shadow:0 0 0 1px ${Gd.lo}}
.seg a.on{color:${Gd.ink};${T.goldSwitch?`background:${Gd.fill};`:''}box-shadow:inset 0 0 0 1.5px ${Gd.line},${M.bevelActive}}
`;
const pg=(t,css,body)=>page(t,FONTS,CSS+css+MCSS+GCSS,body);
const TABS=[['Home','Start'],['Battle','Watch'],['Play','Challenge'],['Learn','Lessons']];
const tabs=on=>`<nav class="tabs">${TABS.map(([t,s])=>`<a class="${t===on?'on':''}"><b>${t}</b>${s}</a>`).join('')}</nav>`;

const home=pg('Legio Chess',`
.top{position:absolute;left:20px;top:20px;color:var(--dim)}
h1{position:absolute;left:20px;top:42px;font-family:Cinzel;font-weight:900;font-size:34px;line-height:34px;letter-spacing:.03em}h1 .c{color:var(--at)}
.tag{position:absolute;left:20px;right:20px;top:134px;font-size:22px;line-height:26px;color:${T.soft}}
.h0{position:absolute;left:20px;right:20px;top:170px}
.ft{position:absolute;left:20px;right:20px;top:182px}
.ft .t{display:flex;justify-content:space-between;margin-bottom:5px}
.ft h2{font-family:Cinzel;font-weight:700;font-size:21px;line-height:24px;letter-spacing:.01em}
.ft .ex{color:var(--dim);margin:2px 0 19px}
.duel{display:grid;grid-template-columns:1fr 1fr;gap:10px;position:relative}
.duel .rod{position:absolute;left:-6px;right:-6px;top:-5px}
.duel .fw{height:76px}.duel .vs{position:absolute;left:50%;top:34px;width:34px;height:34px;margin-left:-17px;border-radius:50%;background:var(--bg);box-shadow:0 0 0 1px var(--acc);display:flex;align-items:center;justify-content:center;font-size:19px;padding-bottom:3px;color:var(--at)}
.duel p{margin-top:2px;display:flex;justify-content:space-between;font-weight:600}.duel p b{font-weight:700;color:var(--at)}
.ft .note{margin-top:10px;color:var(--dim)}
.ft .btn.p{margin-top:6px}.ft .btn.e{margin-top:8px}
.rw{position:absolute;left:20px;right:20px}
.rw .hd{display:flex;justify-content:space-between;align-items:center;padding-top:9px;height:36px}
.rw h3{font-family:Cinzel;font-weight:700;font-size:20px;letter-spacing:.03em}.rw .hd span{color:var(--dim);display:flex;align-items:center;gap:8px}
.rw .hd span:after{content:"›";font-size:26px;line-height:18px;color:var(--at);margin-top:-4px}
.stds{display:grid;grid-template-columns:repeat(5,1fr);gap:6px 10px;margin-top:6px}
.stds i{font-style:normal;height:44px;clip-path:polygon(0 0,100% 0,100% 100%,50% calc(100% - 8px),0 100%);background:${T.lockBg};color:${T.lockFg};font-family:Cinzel;font-weight:700;font-size:15px;display:flex;justify-content:center;padding-top:9px}
.stds i.f{background:${T.passBg};color:${T.passFg}}.stds i.c{background:${T.actBg};color:${T.actFg};font-weight:900}
.less{display:flex;gap:3px;margin-top:6px}.less i{flex:1;height:7px;background:${T.lockBg}}.less i.f{background:${T.passBg}}.less i.c{background:${T.actBg}}
`,`
${LOGO}
<span class="top">Decide in 3</span>
<h1><span class="g">Legio</span><br><span class="c">Chess</span></h1>
<p class="tag S">Raise two armies. Let the engine judge.</p>
<div class="hair h0"></div>
<section class="ft"><div class="t"><span class="lab">Who wins? · No. 007</span><span class="dim">30 pts a side</span></div>
 <h2>Queen vs Three Minors</h2>
 <p class="ex">One queen against two bishops and a knight.</p>
 <div class="duel"><div class="rod"></div><div><div class="fw">${flag('w',QUEEN,170,'ban')}</div><p><span>The Queen</span><b>30 pts</b></p></div>
  <div><div class="fw">${flag('b',MINORS,170,'ban')}</div><p><span>Three Minors</span><b>30 pts</b></p></div><span class="vs S">vs</span></div>
 <p class="note">Stockfish plays both sides.</p>
 <a class="btn p">Watch Stockfish fight (2 games) <span>→</span></a>
 <a class="btn e">Edit armies</a></section>
<section class="rw" style="top:522px"><div class="hair"></div><div class="hd"><h3>Play</h3><span>Difficulty 5/10</span></div>
 <div class="stds">${ROM.map((x,i)=>`<i class="${i<4?'f':i===4?'c':''}">${x}</i>`).join('')}</div></section>
<section class="rw" style="top:668px"><div class="hair"></div><div class="hd"><h3>Learn</h3><span>Lesson 4 of 12</span></div>
 <div class="less">${Array.from({length:12},(_,i)=>`<i class="${i<3?'f':i===3?'c':''}"></i>`).join('')}</div>
 <p class="dim" style="margin-top:7px">Next: piece values — why a queen is worth 9</p></section>
${tabs('Home')}`);

const chip=(k,n)=>`<div class="ch" style="background-color:${T.toneW[k]}"><span class="pc">${G[k]}</span><b>${COST[k]} pt${COST[k]>1?'s':''}</b><em>×${n}</em></div>`;
const army=pg('Legio Chess — Edit armies',`
.hd h1{position:absolute;left:64px;top:21px;font-family:Cinzel;font-weight:900;font-size:22px;line-height:24px;letter-spacing:.03em;white-space:nowrap}
.hd .btn{position:absolute;right:20px;top:10px}
.seg{position:absolute;left:20px;right:20px;top:62px}
.fl{position:absolute;left:20px;right:20px}.fl .t{display:flex;justify-content:space-between;margin-bottom:3px;color:var(--dim)}
.fl .t b{font-weight:700;color:var(--text)}.fl .fw{height:24px;margin-bottom:5px}
.fl.on .t span:first-child b{color:var(--at)}
.rul{position:absolute;left:20px;right:20px;top:202px;height:22px;border-top:1px solid var(--acc);background:repeating-linear-gradient(90deg,var(--acc) 0 1px,transparent 1px 11.633px) 0 0/100% 4px no-repeat}
.rul span{position:absolute;top:5px;font-weight:600;color:var(--dim);transform:translateX(-50%)}
.rul em{position:absolute;left:50%;top:5px;transform:translateX(-50%);font-style:normal;font-weight:600;color:var(--at)}
.cmp{position:absolute;left:20px;right:20px;top:272px;display:flex;justify-content:space-between}.cmp b{font-weight:700;color:var(--at)}
.bw{position:absolute;left:9px;top:293px;width:372px;height:374px;background:${T.frameBg};box-shadow:${T.frameIn};color:${T.frameFg}}
.bw .bd{position:absolute;left:18px;top:2px;width:352px;height:352px;font-size:38px}
.bw .rk{position:absolute;left:1px;top:2px;width:17px;height:352px;display:grid;grid-template-rows:repeat(8,1fr)}
.bw .fi{position:absolute;left:18px;bottom:1px;width:352px;height:18px;display:grid;grid-template-columns:repeat(8,1fr)}
.bw i.c{font-style:normal;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px}
.sq.hl{background:${T.hlFill}}
.sq.hl:after{content:"";position:absolute;inset:0;z-index:1;--c:#1A0A0B;background:
 linear-gradient(var(--c),var(--c)) 0 0/12px 3px,linear-gradient(var(--c),var(--c)) 0 0/3px 12px,
 linear-gradient(var(--c),var(--c)) 100% 0/12px 3px,linear-gradient(var(--c),var(--c)) 100% 0/3px 12px,
 linear-gradient(var(--c),var(--c)) 0 100%/12px 3px,linear-gradient(var(--c),var(--c)) 0 100%/3px 12px,
 linear-gradient(var(--c),var(--c)) 100% 100%/12px 3px,linear-gradient(var(--c),var(--c)) 100% 100%/3px 12px;background-repeat:no-repeat}
.sq.ok:after{content:"";width:14px;height:14px;border-radius:50%;background:#1A0A0B;box-shadow:0 0 0 3px rgba(252,246,232,.9)}
.acts{position:absolute;left:9px;right:9px;top:672px;display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:6px}
.chips{position:absolute;left:9px;right:9px;top:721px;display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.ch{position:relative;height:48px;color:var(--ink);box-shadow:0 0 0 1px var(--acc)}.ch .pc{position:absolute;left:4px;top:8px;font-size:30px;color:var(--ink)}
.ch b{position:absolute;right:5px;top:5px;font-weight:700;line-height:16px}
.ch em{position:absolute;right:5px;bottom:4px;font-style:normal;font-weight:600;line-height:16px}
`,`
${LOGO_S('left:20px;right:auto')}
<div class="hd"><h1>Edit armies</h1><a class="btn p s">Run 2 games →</a></div>
<div class="seg"><a class="on"><span class="pc">${G.K}</span>Editing White</a><a><span class="pc">${G.K}</span>Black</a></div>
<div class="fl on" style="top:112px"><div class="t"><span><b>White</b> · The Queen</span><span><b>30 / 30</b> · 0 pts left</span></div><div class="fw">${flag('w',QUEEN,350)}</div>${legend('w',QUEEN)}</div>
<div class="rul"><span style="left:0;transform:none">0</span><span style="left:33.33%">10</span><em>Points used</em><span style="left:66.66%">20</span><span style="left:100%;transform:translateX(-100%)">30</span></div>
<div class="fl" style="top:226px"><div class="t"><span><b>Black</b> · Three Minors</span><span><b>30 / 30</b> · 0 pts left</span></div><div class="fw">${flag('b',MINORS,350)}</div></div>
<div class="cmp"><b>Equal points</b><span class="dim">Tap a piece to remove or swap it</span></div>
<div class="bw"><div class="rk">${[8,7,6,5,4,3,2,1].map(n=>`<i class="c">${n}</i>`).join('')}</div><div class="bd">${board(START,{d1:'hl',c1:'ok',f1:'ok',g1:'ok'})}</div><div class="fi">${'abcdefgh'.split('').map(n=>`<i class="c">${n}</i>`).join('')}</div></div>
<div class="acts"><a class="btn"><span class="pc">${G.Q}</span>Remove (+9 pts)</a><a class="btn">Swap</a><a class="btn">Undo</a></div>
<div class="chips">${chip('Q',1)}${chip('R',2)}${chip('B',0)}${chip('N',1)}${chip('P',8)}</div>
${tabs('Battle')}`);

const W=318,H=108,MOVES=47;const p2=pts(G2,W,H,5);const area=`${line(p2)}L${W} ${H/2}L0 ${H/2}Z`;
const result=pg('Legio Chess — Result',`
.hd{position:absolute;left:20px;top:16px;color:var(--dim)}
.who{position:absolute;left:20px;top:42px;font-family:Cinzel;font-weight:900;font-size:21px;line-height:22px;letter-spacing:.04em;color:var(--at)}
.score{position:absolute;left:18px;top:72px;font-family:Cinzel;font-weight:900;font-size:70px;line-height:58px;white-space:nowrap}
.score i{font-style:normal;font-weight:700;color:var(--acc);margin:0 10px}
.sl{position:absolute;left:20px;top:138px;font-size:16px;line-height:20px;font-weight:700}
.names{position:absolute;left:20px;right:20px;top:172px;display:grid;grid-template-columns:1fr 1fr;gap:10px;font-weight:600}
.names span{display:flex;justify-content:space-between}.names b{font-weight:700}.names .w,.names .w b{color:var(--at)}
.rod{position:absolute;left:14px;right:14px;top:194px}
.pod{position:absolute;left:20px;right:20px;top:199px;display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:start}
.pod .fw{height:86px}.pod .s .fw{height:46px}
.verd{position:absolute;left:20px;top:278px;width:240px;font-size:25px;line-height:27px;white-space:nowrap}
.pod+.verd{top:253px;width:170px;white-space:normal}
.gr{position:absolute;left:20px;right:20px;top:326px;height:270px}
.gr .t{display:flex;justify-content:space-between;padding:9px 0 7px}.gr .t b{font-weight:700}
.gr svg{position:absolute;left:32px;top:92px;overflow:visible}
.gr .cap{position:absolute;left:0;right:0;top:232px;color:var(--dim)}
.acts{position:absolute;left:20px;right:20px;top:614px;display:grid;grid-template-columns:1fr 1fr;gap:8px}.acts .p{grid-column:1/3}
`,`
${LOGO_S()}
<div class="hd">Queen vs Three Minors · 2 games</div>
<div class="who">Three Minors win</div>
<div class="score">1<i>–</i>0</div>
<p class="sl">Three Minors 1 – 0 · 1 draw</p>
<div class="names"><span>The Queen<b>0 wins</b></span><span class="w">Three Minors<b>1 win</b></span></div>
<div class="rod"></div>
<section class="pod">
 <div class="s"><div class="fw">${flag('w',QUEEN,170,'ban')}</div></div>
 <div><div class="fw">${flag('b',MINORS,170,'ban')}</div></div>
</section>
<p class="verd S">The Minors<br>hold the field.</p>
<section class="gr"><div class="hair"></div><div class="t"><b>Who was ahead</b><span class="dim">Engine evaluation</span></div>
 <div class="seg"><a>Game 1 · draw</a><a class="on">Game 2 · Minors won</a></div>
 <svg width="${W}" height="${H+24}" viewBox="0 0 ${W} ${H+24}">
  <defs><clipPath id="up"><rect width="${W}" height="${H/2}"/></clipPath><clipPath id="dn"><rect y="${H/2}" width="${W}" height="${H/2}"/></clipPath>
   <pattern id="hx" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="${T.dnFill}"/><rect width="2" height="7" fill="${T.dnPat}" opacity=".7"/></pattern></defs>
  <path d="${area}" fill="${T.upFill}" clip-path="url(#up)"/><path d="${area}" fill="url(#hx)" clip-path="url(#dn)"/>
  <path d="${line(p2)}" fill="none" stroke="${T.accText}" stroke-width="2" stroke-linejoin="round"/>
  <line x1="-6" x2="${W}" y1="${H/2}" y2="${H/2}" stroke="${T.dim}" stroke-width="1"/>
  <text x="-12" y="${H/2+5}" fill="${T.dim}" font-size="14" font-weight="600" font-family="Inter" text-anchor="end">0</text>
  ${Array.from({length:MOVES+1},(_,m)=>m%5===0?`<line x1="${(m/MOVES*W).toFixed(1)}" x2="${(m/MOVES*W).toFixed(1)}" y1="${H}" y2="${H+(m%10===0?7:4)}" stroke="${T.acc}" stroke-width="1"/>`:'').join('')}
  <line x1="0" x2="${W}" y1="${H}" y2="${H}" stroke="${T.acc}"/>
  ${[10,20,30,40].map(m=>`<text x="${(m/MOVES*W).toFixed(1)}" y="${H+22}" fill="${T.dim}" font-size="14" font-weight="500" font-family="Inter" text-anchor="middle">${m}</text>`).join('')}
  <text x="0" y="${H+22}" fill="${T.dim}" font-size="14" font-weight="500" font-family="Inter">Move</text>
  <text x="60" y="14" fill="${T.text}" font-size="14" font-weight="600" font-family="Inter">Queen better</text>
  <text x="2" y="${H-8}" fill="${T.text}" font-size="14" font-weight="600" font-family="Inter">Minors better</text>
  <text x="${W}" y="14" fill="${T.accText}" font-size="14" font-weight="700" font-family="Inter" text-anchor="end">Mate on move 47</text>
 </svg>
 <p class="cap">Above 0 = Queen side better, below 0 = Minors better</p></section>
<div class="acts"><a class="btn p">Share card <span>→</span></a><a class="btn">Rematch</a><a class="btn">Edit armies</a></div>
${tabs('Battle')}`);
return {home,army,result};
}
export default make(DARK);
