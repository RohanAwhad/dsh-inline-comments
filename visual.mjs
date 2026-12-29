// Synthetic visual evidence for INT-007 (rendered link and file-path chip comments).
// Offline only: route-fulfilled https://int005-visual.invalid assets, no live DSH, no network.
// Fixture host structure, selection helpers, pinned math DOM and file-chip shapes are adapted
// read-only from logs/hai-build-loop/INT-007-file-math.test.mjs in the INT-007 worktree.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const OUT = fileURLToPath(new URL('.', import.meta.url));
const ROOT = process.env.INT007_WORKTREE ? resolve(process.env.INT007_WORKTREE) : process.cwd();
const ORIGIN = 'https://int005-visual.invalid';
const SESSION_ID = 'session-766a1f34-7972-46ab-9776-5bafe428d564';
const SEALED_CLIENT_SHA256 = '6a8c718aa8f695e27f6b1c29bb3b5e56fada810d912743049fa544e9588568fa';
const VIEWPORT = { width: 1280, height: 800 };
const KATEX_CSS = ".katex{text-indent:0;text-rendering:auto;font:1.21em/1.2 KaTeX_Main,Times New Roman,serif;position:relative}\n.katex *{border-color:currentColor;-ms-high-contrast-adjust:none!important}\n.katex .katex-version:after{content:\"0.18.7\"}\n.katex .katex-mathml{-webkit-clip-path:inset(50%);clip-path:inset(50%);border:0;width:1px;height:1px;padding:0;position:absolute;overflow:hidden}\n.katex .katex-html>.katex-newline{display:block}\n.katex .katex-base{white-space:nowrap;width:min-content;position:relative}\n.katex .katex-base,.katex .katex-strut{display:inline-block}\n.katex .textbf{font-weight:700}\n.katex .textit{font-style:italic}\n.katex .textrm{font-family:KaTeX_Main}\n.katex .textsf{font-family:KaTeX_SansSerif}\n.katex .texttt{font-family:KaTeX_Typewriter}\n.katex .mathnormal{font-family:KaTeX_Math;font-style:italic}\n.katex .mathit{font-family:KaTeX_Main;font-style:italic}\n.katex .mathrm{font-style:normal}\n.katex .mathbf{font-family:KaTeX_Main;font-weight:700}\n.katex .boldsymbol{font-family:KaTeX_Math;font-style:italic;font-weight:700}\n.katex .amsrm,.katex .mathbb,.katex .textbb{font-family:KaTeX_AMS}\n.katex .mathcal{font-family:KaTeX_Caligraphic}\n.katex .mathfrak,.katex .textfrak{font-family:KaTeX_Fraktur}\n.katex .mathboldfrak,.katex .textboldfrak{font-family:KaTeX_Fraktur;font-weight:700}\n.katex .mathtt{font-family:KaTeX_Typewriter}\n.katex .mathscr,.katex .textscr{font-family:KaTeX_Script}\n.katex .mathsf,.katex .textsf{font-family:KaTeX_SansSerif}\n.katex .mathboldsf,.katex .textboldsf{font-family:KaTeX_SansSerif;font-weight:700}\n.katex .mathitsf,.katex .mathsfit,.katex .textitsf{font-family:KaTeX_SansSerif;font-style:italic}\n.katex .mainrm{font-family:KaTeX_Main;font-style:normal}\n.katex .vlist-t{border-collapse:collapse;table-layout:fixed;display:inline-table}\n.katex .vlist-r{display:table-row}\n.katex .vlist{vertical-align:bottom;display:table-cell;position:relative}\n.katex .vlist>span{height:0;display:block;position:relative}\n.katex .vlist>span>span{display:inline-block}\n.katex .vlist>span>.pstrut{width:0;overflow:hidden}\n.katex .vlist-t2{margin-right:-2px}\n.katex .vlist-s{vertical-align:bottom;width:2px;min-width:2px;font-size:1px;display:table-cell}\n.katex .katex-vbox{flex-direction:column;align-items:baseline;display:inline-flex}\n.katex .katex-thinbox{flex-direction:row;width:0;max-width:0;display:inline-flex}\n.katex .msupsub{text-align:left}\n.katex .mfrac>span>span{text-align:center}\n.katex .mfrac .frac-line{border-bottom-style:solid;width:100%;display:inline-block}\n.katex .katex-hdashline,.katex .katex-hline,.katex .katex-overline .overline-line,.katex .katex-rule,.katex .katex-underline .underline-line,.katex .mfrac .frac-line{min-height:1px}\n.katex .mspace{display:inline-block}\n.katex .katex-smash{line-height:0;display:inline}\n.katex .clap,.katex .llap,.katex .rlap{width:0;position:relative}\n.katex .clap>.katex-inner,.katex .llap>.katex-inner,.katex .rlap>.katex-inner{position:absolute}\n.katex .clap>.katex-fix,.katex .llap>.katex-fix,.katex .rlap>.katex-fix{display:inline-block}\n.katex .llap>.katex-inner{right:0}\n.katex .clap>.katex-inner,.katex .rlap>.katex-inner{left:0}\n.katex .clap>.katex-inner>span{margin-left:-50%;margin-right:50%}\n.katex .katex-rule{border:0 solid;display:inline-block;position:relative}\n.katex .katex-hline,.katex .katex-overline .overline-line,.katex .katex-underline .underline-line{border-bottom-style:solid;width:100%;display:inline-block}\n.katex .katex-hdashline{border-bottom-style:dashed;width:100%;display:inline-block}\n.katex .sqrt>.katex-root{margin-left:.277778em;margin-right:-.555556em}\n.katex .fontsize-ensurer.reset-size1.size1,.katex .katex-sizing.reset-size1.size1{font-size:1em}\n.katex .fontsize-ensurer.reset-size1.size2,.katex .katex-sizing.reset-size1.size2{font-size:1.2em}\n.katex .fontsize-ensurer.reset-size1.size3,.katex .katex-sizing.reset-size1.size3{font-size:1.4em}\n.katex .fontsize-ensurer.reset-size1.size4,.katex .katex-sizing.reset-size1.size4{font-size:1.6em}\n.katex .fontsize-ensurer.reset-size1.size5,.katex .katex-sizing.reset-size1.size5{font-size:1.8em}\n.katex .fontsize-ensurer.reset-size1.size6,.katex .katex-sizing.reset-size1.size6{font-size:2em}\n.katex .fontsize-ensurer.reset-size1.size7,.katex .katex-sizing.reset-size1.size7{font-size:2.4em}\n.katex .fontsize-ensurer.reset-size1.size8,.katex .katex-sizing.reset-size1.size8{font-size:2.88em}\n.katex .fontsize-ensurer.reset-size1.size9,.katex .katex-sizing.reset-size1.size9{font-size:3.456em}\n.katex .fontsize-ensurer.reset-size1.size10,.katex .katex-sizing.reset-size1.size10{font-size:4.148em}\n.katex .fontsize-ensurer.reset-size1.size11,.katex .katex-sizing.reset-size1.size11{font-size:4.976em}\n.katex .fontsize-ensurer.reset-size2.size1,.katex .katex-sizing.reset-size2.size1{font-size:.833333em}\n.katex .fontsize-ensurer.reset-size2.size2,.katex .katex-sizing.reset-size2.size2{font-size:1em}\n.katex .fontsize-ensurer.reset-size2.size3,.katex .katex-sizing.reset-size2.size3{font-size:1.16667em}\n.katex .fontsize-ensurer.reset-size2.size4,.katex .katex-sizing.reset-size2.size4{font-size:1.33333em}\n.katex .fontsize-ensurer.reset-size2.size5,.katex .katex-sizing.reset-size2.size5{font-size:1.5em}\n.katex .fontsize-ensurer.reset-size2.size6,.katex .katex-sizing.reset-size2.size6{font-size:1.66667em}\n.katex .fontsize-ensurer.reset-size2.size7,.katex .katex-sizing.reset-size2.size7{font-size:2em}\n.katex .fontsize-ensurer.reset-size2.size8,.katex .katex-sizing.reset-size2.size8{font-size:2.4em}\n.katex .fontsize-ensurer.reset-size2.size9,.katex .katex-sizing.reset-size2.size9{font-size:2.88em}\n.katex .fontsize-ensurer.reset-size2.size10,.katex .katex-sizing.reset-size2.size10{font-size:3.45667em}\n.katex .fontsize-ensurer.reset-size2.size11,.katex .katex-sizing.reset-size2.size11{font-size:4.14667em}\n.katex .fontsize-ensurer.reset-size3.size1,.katex .katex-sizing.reset-size3.size1{font-size:.714286em}\n.katex .fontsize-ensurer.reset-size3.size2,.katex .katex-sizing.reset-size3.size2{font-size:.857143em}\n.katex .fontsize-ensurer.reset-size3.size3,.katex .katex-sizing.reset-size3.size3{font-size:1em}\n.katex .fontsize-ensurer.reset-size3.size4,.katex .katex-sizing.reset-size3.size4{font-size:1.14286em}\n.katex .fontsize-ensurer.reset-size3.size5,.katex .katex-sizing.reset-size3.size5{font-size:1.28571em}\n.katex .fontsize-ensurer.reset-size3.size6,.katex .katex-sizing.reset-size3.size6{font-size:1.42857em}\n.katex .fontsize-ensurer.reset-size3.size7,.katex .katex-sizing.reset-size3.size7{font-size:1.71429em}\n.katex .fontsize-ensurer.reset-size3.size8,.katex .katex-sizing.reset-size3.size8{font-size:2.05714em}\n.katex .fontsize-ensurer.reset-size3.size9,.katex .katex-sizing.reset-size3.size9{font-size:2.46857em}\n.katex .fontsize-ensurer.reset-size3.size10,.katex .katex-sizing.reset-size3.size10{font-size:2.96286em}\n.katex .fontsize-ensurer.reset-size3.size11,.katex .katex-sizing.reset-size3.size11{font-size:3.55429em}\n.katex .fontsize-ensurer.reset-size4.size1,.katex .katex-sizing.reset-size4.size1{font-size:.625em}\n.katex .fontsize-ensurer.reset-size4.size2,.katex .katex-sizing.reset-size4.size2{font-size:.75em}\n.katex .fontsize-ensurer.reset-size4.size3,.katex .katex-sizing.reset-size4.size3{font-size:.875em}\n.katex .fontsize-ensurer.reset-size4.size4,.katex .katex-sizing.reset-size4.size4{font-size:1em}\n.katex .fontsize-ensurer.reset-size4.size5,.katex .katex-sizing.reset-size4.size5{font-size:1.125em}\n.katex .fontsize-ensurer.reset-size4.size6,.katex .katex-sizing.reset-size4.size6{font-size:1.25em}\n.katex .fontsize-ensurer.reset-size4.size7,.katex .katex-sizing.reset-size4.size7{font-size:1.5em}\n.katex .fontsize-ensurer.reset-size4.size8,.katex .katex-sizing.reset-size4.size8{font-size:1.8em}\n.katex .fontsize-ensurer.reset-size4.size9,.katex .katex-sizing.reset-size4.size9{font-size:2.16em}\n.katex .fontsize-ensurer.reset-size4.size10,.katex .katex-sizing.reset-size4.size10{font-size:2.5925em}\n.katex .fontsize-ensurer.reset-size4.size11,.katex .katex-sizing.reset-size4.size11{font-size:3.11em}\n.katex .fontsize-ensurer.reset-size5.size1,.katex .katex-sizing.reset-size5.size1{font-size:.555556em}\n.katex .fontsize-ensurer.reset-size5.size2,.katex .katex-sizing.reset-size5.size2{font-size:.666667em}\n.katex .fontsize-ensurer.reset-size5.size3,.katex .katex-sizing.reset-size5.size3{font-size:.777778em}\n.katex .fontsize-ensurer.reset-size5.size4,.katex .katex-sizing.reset-size5.size4{font-size:.888889em}\n.katex .fontsize-ensurer.reset-size5.size5,.katex .katex-sizing.reset-size5.size5{font-size:1em}\n.katex .fontsize-ensurer.reset-size5.size6,.katex .katex-sizing.reset-size5.size6{font-size:1.11111em}\n.katex .fontsize-ensurer.reset-size5.size7,.katex .katex-sizing.reset-size5.size7{font-size:1.33333em}\n.katex .fontsize-ensurer.reset-size5.size8,.katex .katex-sizing.reset-size5.size8{font-size:1.6em}\n.katex .fontsize-ensurer.reset-size5.size9,.katex .katex-sizing.reset-size5.size9{font-size:1.92em}\n.katex .fontsize-ensurer.reset-size5.size10,.katex .katex-sizing.reset-size5.size10{font-size:2.30444em}\n.katex .fontsize-ensurer.reset-size5.size11,.katex .katex-sizing.reset-size5.size11{font-size:2.76444em}\n.katex .fontsize-ensurer.reset-size6.size1,.katex .katex-sizing.reset-size6.size1{font-size:.5em}\n.katex .fontsize-ensurer.reset-size6.size2,.katex .katex-sizing.reset-size6.size2{font-size:.6em}\n.katex .fontsize-ensurer.reset-size6.size3,.katex .katex-sizing.reset-size6.size3{font-size:.7em}\n.katex .fontsize-ensurer.reset-size6.size4,.katex .katex-sizing.reset-size6.size4{font-size:.8em}\n.katex .fontsize-ensurer.reset-size6.size5,.katex .katex-sizing.reset-size6.size5{font-size:.9em}\n.katex .fontsize-ensurer.reset-size6.size6,.katex .katex-sizing.reset-size6.size6{font-size:1em}\n.katex .fontsize-ensurer.reset-size6.size7,.katex .katex-sizing.reset-size6.size7{font-size:1.2em}\n.katex .fontsize-ensurer.reset-size6.size8,.katex .katex-sizing.reset-size6.size8{font-size:1.44em}\n.katex .fontsize-ensurer.reset-size6.size9,.katex .katex-sizing.reset-size6.size9{font-size:1.728em}\n.katex .fontsize-ensurer.reset-size6.size10,.katex .katex-sizing.reset-size6.size10{font-size:2.074em}\n.katex .fontsize-ensurer.reset-size6.size11,.katex .katex-sizing.reset-size6.size11{font-size:2.488em}\n.katex .fontsize-ensurer.reset-size7.size1,.katex .katex-sizing.reset-size7.size1{font-size:.416667em}\n.katex .fontsize-ensurer.reset-size7.size2,.katex .katex-sizing.reset-size7.size2{font-size:.5em}\n.katex .fontsize-ensurer.reset-size7.size3,.katex .katex-sizing.reset-size7.size3{font-size:.583333em}\n.katex .fontsize-ensurer.reset-size7.size4,.katex .katex-sizing.reset-size7.size4{font-size:.666667em}\n.katex .fontsize-ensurer.reset-size7.size5,.katex .katex-sizing.reset-size7.size5{font-size:.75em}\n.katex .fontsize-ensurer.reset-size7.size6,.katex .katex-sizing.reset-size7.size6{font-size:.833333em}\n.katex .fontsize-ensurer.reset-size7.size7,.katex .katex-sizing.reset-size7.size7{font-size:1em}\n.katex .fontsize-ensurer.reset-size7.size8,.katex .katex-sizing.reset-size7.size8{font-size:1.2em}\n.katex .fontsize-ensurer.reset-size7.size9,.katex .katex-sizing.reset-size7.size9{font-size:1.44em}\n.katex .fontsize-ensurer.reset-size7.size10,.katex .katex-sizing.reset-size7.size10{font-size:1.72833em}\n.katex .fontsize-ensurer.reset-size7.size11,.katex .katex-sizing.reset-size7.size11{font-size:2.07333em}\n.katex .fontsize-ensurer.reset-size8.size1,.katex .katex-sizing.reset-size8.size1{font-size:.347222em}\n.katex .fontsize-ensurer.reset-size8.size2,.katex .katex-sizing.reset-size8.size2{font-size:.416667em}\n.katex .fontsize-ensurer.reset-size8.size3,.katex .katex-sizing.reset-size8.size3{font-size:.486111em}\n.katex .fontsize-ensurer.reset-size8.size4,.katex .katex-sizing.reset-size8.size4{font-size:.555556em}\n.katex .fontsize-ensurer.reset-size8.size5,.katex .katex-sizing.reset-size8.size5{font-size:.625em}\n.katex .fontsize-ensurer.reset-size8.size6,.katex .katex-sizing.reset-size8.size6{font-size:.694444em}\n.katex .fontsize-ensurer.reset-size8.size7,.katex .katex-sizing.reset-size8.size7{font-size:.833333em}\n.katex .fontsize-ensurer.reset-size8.size8,.katex .katex-sizing.reset-size8.size8{font-size:1em}\n.katex .fontsize-ensurer.reset-size8.size9,.katex .katex-sizing.reset-size8.size9{font-size:1.2em}\n.katex .fontsize-ensurer.reset-size8.size10,.katex .katex-sizing.reset-size8.size10{font-size:1.44028em}\n.katex .fontsize-ensurer.reset-size8.size11,.katex .katex-sizing.reset-size8.size11{font-size:1.72778em}\n.katex .fontsize-ensurer.reset-size9.size1,.katex .katex-sizing.reset-size9.size1{font-size:.289352em}\n.katex .fontsize-ensurer.reset-size9.size2,.katex .katex-sizing.reset-size9.size2{font-size:.347222em}\n.katex .fontsize-ensurer.reset-size9.size3,.katex .katex-sizing.reset-size9.size3{font-size:.405093em}\n.katex .fontsize-ensurer.reset-size9.size4,.katex .katex-sizing.reset-size9.size4{font-size:.462963em}\n.katex .fontsize-ensurer.reset-size9.size5,.katex .katex-sizing.reset-size9.size5{font-size:.520833em}\n.katex .fontsize-ensurer.reset-size9.size6,.katex .katex-sizing.reset-size9.size6{font-size:.578704em}\n.katex .fontsize-ensurer.reset-size9.size7,.katex .katex-sizing.reset-size9.size7{font-size:.694444em}\n.katex .fontsize-ensurer.reset-size9.size8,.katex .katex-sizing.reset-size9.size8{font-size:.833333em}\n.katex .fontsize-ensurer.reset-size9.size9,.katex .katex-sizing.reset-size9.size9{font-size:1em}\n.katex .fontsize-ensurer.reset-size9.size10,.katex .katex-sizing.reset-size9.size10{font-size:1.20023em}\n.katex .fontsize-ensurer.reset-size9.size11,.katex .katex-sizing.reset-size9.size11{font-size:1.43981em}\n.katex .fontsize-ensurer.reset-size10.size1,.katex .katex-sizing.reset-size10.size1{font-size:.24108em}\n.katex .fontsize-ensurer.reset-size10.size2,.katex .katex-sizing.reset-size10.size2{font-size:.289296em}\n.katex .fontsize-ensurer.reset-size10.size3,.katex .katex-sizing.reset-size10.size3{font-size:.337512em}\n.katex .fontsize-ensurer.reset-size10.size4,.katex .katex-sizing.reset-size10.size4{font-size:.385728em}\n.katex .fontsize-ensurer.reset-size10.size5,.katex .katex-sizing.reset-size10.size5{font-size:.433944em}\n.katex .fontsize-ensurer.reset-size10.size6,.katex .katex-sizing.reset-size10.size6{font-size:.48216em}\n.katex .fontsize-ensurer.reset-size10.size7,.katex .katex-sizing.reset-size10.size7{font-size:.578592em}\n.katex .fontsize-ensurer.reset-size10.size8,.katex .katex-sizing.reset-size10.size8{font-size:.694311em}\n.katex .fontsize-ensurer.reset-size10.size9,.katex .katex-sizing.reset-size10.size9{font-size:.833173em}\n.katex .fontsize-ensurer.reset-size10.size10,.katex .katex-sizing.reset-size10.size10{font-size:1em}\n.katex .fontsize-ensurer.reset-size10.size11,.katex .katex-sizing.reset-size10.size11{font-size:1.19961em}\n.katex .fontsize-ensurer.reset-size11.size1,.katex .katex-sizing.reset-size11.size1{font-size:.200965em}\n.katex .fontsize-ensurer.reset-size11.size2,.katex .katex-sizing.reset-size11.size2{font-size:.241158em}\n.katex .fontsize-ensurer.reset-size11.size3,.katex .katex-sizing.reset-size11.size3{font-size:.281351em}\n.katex .fontsize-ensurer.reset-size11.size4,.katex .katex-sizing.reset-size11.size4{font-size:.321543em}\n.katex .fontsize-ensurer.reset-size11.size5,.katex .katex-sizing.reset-size11.size5{font-size:.361736em}\n.katex .fontsize-ensurer.reset-size11.size6,.katex .katex-sizing.reset-size11.size6{font-size:.401929em}\n.katex .fontsize-ensurer.reset-size11.size7,.katex .katex-sizing.reset-size11.size7{font-size:.482315em}\n.katex .fontsize-ensurer.reset-size11.size8,.katex .katex-sizing.reset-size11.size8{font-size:.578778em}\n.katex .fontsize-ensurer.reset-size11.size9,.katex .katex-sizing.reset-size11.size9{font-size:.694534em}\n.katex .fontsize-ensurer.reset-size11.size10,.katex .katex-sizing.reset-size11.size10{font-size:.833601em}\n.katex .fontsize-ensurer.reset-size11.size11,.katex .katex-sizing.reset-size11.size11{font-size:1em}\n.katex .delimsizing.size1{font-family:KaTeX_Size1}\n.katex .delimsizing.size2{font-family:KaTeX_Size2}\n.katex .delimsizing.size3{font-family:KaTeX_Size3}\n.katex .delimsizing.size4{font-family:KaTeX_Size4}\n.katex .delimsizing.mult .delim-size1>span{font-family:KaTeX_Size1}\n.katex .delimsizing.mult .delim-size4>span{font-family:KaTeX_Size4}\n.katex .nulldelimiter{width:.12em;display:inline-block}\n.katex .delimcenter,.katex .op-symbol{position:relative}\n.katex .op-symbol.small-op{font-family:KaTeX_Size1}\n.katex .op-symbol.large-op{font-family:KaTeX_Size2}\n.katex .katex-accent>.vlist-t,.katex .op-limits>.vlist-t{text-align:center}\n.katex .katex-accent .accent-body{position:relative}\n.katex .katex-accent .accent-body:not(.accent-full){width:0}\n.katex .katex-overlay{display:block}\n.katex .mtable .vertical-separator{min-width:1px;display:inline-block}\n.katex .mtable .arraycolsep{display:inline-block}\n.katex .mtable .col-align-c>.vlist-t{text-align:center}\n.katex .mtable .col-align-l>.vlist-t{text-align:left}\n.katex .mtable .col-align-r>.vlist-t{text-align:right}\n.katex .svg-align{text-align:left}\n.katex svg{fill:currentColor;stroke:currentColor;height:inherit;width:100%;display:block;position:absolute}\n.katex svg path{stroke:none}\n.katex svg{fill-rule:nonzero;fill-opacity:1;stroke-width:1px;stroke-linecap:butt;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;stroke-opacity:1}\n.katex img{border-style:none;min-width:0;max-width:none;min-height:0;max-height:none}\n.katex .katex-stretchy{width:100%;display:block;position:relative;overflow:hidden}\n.katex .katex-stretchy:after,.katex .katex-stretchy:before{content:\"\"}\n.katex .hide-tail{width:100%;position:relative;overflow:hidden}\n.katex .halfarrow-left{width:50.2%;position:absolute;left:0;overflow:hidden}\n.katex .halfarrow-right{width:50.2%;position:absolute;right:0;overflow:hidden}\n.katex .brace-left{width:25.1%;position:absolute;left:0;overflow:hidden}\n.katex .brace-center{width:50%;position:absolute;left:25%;overflow:hidden}\n.katex .brace-right{width:25.1%;position:absolute;right:0;overflow:hidden}\n.katex .x-arrow-pad{padding:0 .5em}\n.katex .cd-arrow-pad{padding:0 .55556em 0 .27778em}\n.katex .mover,.katex .munder,.katex .x-arrow{text-align:center}\n.katex .boxpad{padding:0 .3em}\n.katex .fbox,.katex .fcolorbox{box-sizing:border-box;border:.04em solid}\n.katex .cancel-pad{padding:0 .2em}\n.katex .cancel-lap{margin-left:-.2em;margin-right:-.2em}\n.katex .katex-sout{border-bottom-style:solid;border-bottom-width:.08em}\n.katex .angl{box-sizing:border-box;border-top:.049em solid;border-right:.049em solid;margin-right:.03889em}\n.katex .anglpad{padding:0 .03889em}\n.katex .reflectbox{display:inline-block;transform:scaleX(-1)}\n.katex .eqn-num:before{content:\"(\" counter(katexEqnNo) \")\";counter-increment:katexEqnNo}\n.katex .mml-eqn-num:before{content:\"(\" counter(mmlEqnNo) \")\";counter-increment:mmlEqnNo}\n.katex .mtr-glue{width:50%}\n.katex .cd-vert-arrow{display:inline-block;position:relative}\n.katex .cd-label-left{text-align:left;display:inline-block;position:absolute;right:calc(50% + .3em)}\n.katex .cd-label-right{text-align:right;display:inline-block;position:absolute;left:calc(50% + .3em)}\n.katex-display{text-align:center;margin:1em 0;display:block}\n.katex-display>.katex{text-align:center;white-space:nowrap;display:block}\n.katex-display>.katex>.katex-html{display:block;position:relative}\n.katex-display>.katex>.katex-html>.katex-tag{position:absolute;right:0}\n.katex-display.leqno>.katex>.katex-html>.katex-tag{left:0;right:auto}\n.katex-display.fleqn>.katex{text-align:left;padding-left:2em}";
const PIN_FILE = 'logs/hai-spec-loop/INT-007/pins.sha256';
const POST_REACT_FILE = 'logs/hai-spec-loop/INT-005/pins/katex-0.18.7-post-react.json';
const HARNESS_FILE = 'logs/hai-build-loop/INT-007-shapes.test.mjs';
const ARTIFACTS = [
  'selection-add.png', 'selection-editor.png', 'selection-saved.png', 'selection-reopened.png',
  'chip-add.png', 'chip-editor.png',
  'preview-selection-add.png', 'preview-selection-editor.png',
  'walkthrough.webm', 'walkthrough.mp4', 'manifest.json',
];
const sleep = (ms) => new Promise((resolveSleep) => setTimeout(resolveSleep, ms));

for (const name of ARTIFACTS) {
  if (name === 'manifest.json') continue;
  try { unlinkSync(join(OUT, name)); } catch {}
}

assert.ok(existsSync(join(ROOT, 'client.js')), 'run from the INT-007 worktree (client.js must exist): ' + ROOT);
assert.ok(existsSync(join(ROOT, '.hai/node_modules/playwright/index.mjs')), 'missing worktree Playwright');
assert.ok(existsSync(join(ROOT, HARNESS_FILE)), 'missing reviewer harness');
const clientBytes = readFileSync(join(ROOT, 'client.js'));
const clientSha = createHash('sha256').update(clientBytes).digest('hex');
assert.equal(clientSha, SEALED_CLIENT_SHA256, 'client.js must be the sealed INT-007 artifact');
const harnessSha = createHash('sha256').update(readFileSync(join(ROOT, HARNESS_FILE))).digest('hex');

const { chromium } = await import(pathToFileURL(join(ROOT, '.hai/node_modules/playwright/index.mjs')).href);
const { build } = await import(pathToFileURL(join(ROOT, 'node_modules/esbuild/lib/main.js')).href);
const playwrightVersion = JSON.parse(readFileSync(join(ROOT, '.hai/node_modules/playwright/package.json'), 'utf8')).version;
const git = (args) => {
  const result = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() : null;
};
const top = git(['rev-parse', '--show-toplevel']);
assert.equal(top && resolve(top), ROOT, 'run from the INT-007 worktree root: ' + ROOT + ' (git top ' + top + ')');
const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']);
const head = git(['rev-parse', 'HEAD']);
assert.ok(branch && branch.startsWith('hai/INT-007'), 'unexpected worktree branch: ' + branch);

// Reviewer-owned pins must verify before any fixture is rendered.
const pinCheck = spawnSync('shasum', ['-a', '256', '-c', PIN_FILE], { cwd: ROOT, encoding: 'utf8' });
assert.equal(pinCheck.status, 0, 'renderer pins must verify:\n' + pinCheck.stdout + pinCheck.stderr);
const pinOk = pinCheck.stdout.split('\n').filter((line) => /: OK$/.test(line));
assert.equal(pinOk.length, 44, 'all 44 pinned entries must verify:\n' + pinCheck.stdout);
const post = JSON.parse(readFileSync(join(ROOT, POST_REACT_FILE), 'utf8')).post_react_dom;
const X2 = post['x^2 | display=false'];
const X2D = post['x^2 | display=true'];
const FRAC = post['\\frac{1}{2} | display=false'];
assert.ok(X2.startsWith('<span class="katex">'), 'pinned inline x^2 post-React fixture');
assert.ok(X2D.startsWith('<span class="katex-display">'), 'pinned display x^2 post-React fixture');
assert.ok(FRAC.startsWith('<span class="katex">'), 'pinned inline fraction post-React fixture');

// --- Pinned DSH file-chip glyph and assistant inline-code chip DOM -------------------------------
const iconV3Fallback = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"><path vector-effect="non-scaling-stroke" d="M7.99986 14.0887C11.3626 14.0887 14.0886 11.3627 14.0886 7.99998C14.0886 4.63727 11.3626 1.91125 7.99986 1.91125C4.63715 1.91125 1.91113 4.63727 1.91113 7.99998C1.91113 11.3627 4.63715 14.0887 7.99986 14.0887Z" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M2.34619 8H13.6538" stroke="currentColor" stroke-linecap="square"></path><path vector-effect="non-scaling-stroke" d="M7.99976 14.0889C9.23509 14.0889 10.1743 11.3629 10.1743 8.00006C10.1743 4.63739 9.23509 1.91138 7.99976 1.91138" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M7.99973 14.0889C6.76445 14.0889 5.8252 11.3629 5.8252 8.00006C5.8252 4.63739 6.76445 1.91138 7.99973 1.91138" stroke="currentColor"></path></svg>';
const iconV3Site = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="-2 -2 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M8 1C4.13401 1 1 4.13401 1 8C1 11.866 4.13401 15 8 15C11.866 15 15 11.866 15 8C15 4.13401 11.866 1 8 1Z" fill="currentColor"></path></svg>';
const iconV3Code = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"><path vector-effect="non-scaling-stroke" d="M4.67398 4.25061L1.36094 7.86484C1.29085 7.9413 1.29085 8.05866 1.36094 8.13513L4.67398 11.7494" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M11.3262 4.25061L14.6392 7.86484C14.7093 7.9413 14.7093 8.05866 14.6392 8.13513L11.3262 11.7494" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M9.56222 3.62573L6.43774 12.3743" stroke="currentColor"></path></svg>';
const iconV3Paper = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"><path vector-effect="non-scaling-stroke" d="M3.75275 14.271H12.2473C12.7749 14.271 13.2027 13.8433 13.2027 13.3156V5.91732C13.2027 5.65958 13.0985 5.41276 12.9139 5.23293L9.59477 2.00011C9.4164 1.82636 9.17717 1.72913 8.9282 1.72913H3.75275C3.22511 1.72913 2.79736 2.15686 2.79736 2.68451V13.3156C2.79736 13.8433 3.22511 14.271 3.75275 14.271Z" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M8.84888 1.83838V4.94133C8.84888 5.46896 9.2766 5.89671 9.80426 5.89671H13.157" stroke="currentColor"></path></svg>';
const codeFileChip = (label, title = label, icon = iconV3Code) => `<code><button type="button" class="G5Nw3G_fileMention" title="${title}" aria-label="${label}" tabindex="0">${icon}${label}</button></code>`;
const externalLink = (text, href, icon = iconV3Site, sidebar = false) =>
  `<a href="${href}"${sidebar ? '' : ' tabindex="0"'} target="_blank" rel="noopener noreferrer">${icon}${text}</a>`;
// Synthetic assistant response and sidebar Markdown preview. Math DOM is the pinned
// KaTeX 0.18.7 post-React output; the chip DOM mirrors the pinned inline-code file chip.
const assistantBody = `<p id="assistant-p">DEC-132 review: ${externalLink('WLP-8086', 'https://github.com/RohanAwhad/dsh-inline-comments')} and ${codeFileChip('gateway.py')} plus ${codeFileChip('INT-027', 'INT-027', iconV3Paper)} for details.</p>
<p id="assistant-para2">The opening paragraph links the ticket and the file-path chips that the reviewer needs to inspect.</p>
<p id="assistant-math-p">Inline math ${X2} remains selectable after the fix.</p>`;
const previewBody = `<h2>Notes preview</h2>
<p id="notes-p">Preview ${externalLink('WLP-8086', 'https://github.com/RohanAwhad/dsh-inline-comments', iconV3Site, true)} and ${externalLink('fallback link', 'https://example.invalid/x', iconV3Fallback, true)} for details.</p>
<p id="notes-plain">Plain markdown words for selection remain commentable.</p>
<h3>Inline math</h3>
<p id="notes-math">Inline math ${X2} here.</p>
${X2D}`;

// --- Presentation shell (structural data attributes remain faithful to the reviewer fixture) -------------
const CSS = `:root{
 --dsw-font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
 --dsw-alias-bg-base:#f4f7fa;--dsw-alias-bg-overlay:#ffffff;--dsw-alias-label-primary:#132039;
 --dsw-alias-brand-primary:#14556e;--dsw-alias-label-secondary:#5a6b80;--dsw-alias-border-l2:#d6dee8;
 --dsw-alias-bg-layer-1:#f7f9fb;--dsw-alias-bg-layer-2:#eef3f8;--dsw-alias-state-error-primary:#c0392b;
}
*{box-sizing:border-box}
html,body{margin:0;height:100%;overflow:hidden;font:14px/1.5 var(--dsw-font-family);background:#e9eef4;color:#132039;-webkit-font-smoothing:antialiased}
#shell{display:grid;grid-template-columns:minmax(0,1fr) 460px;height:100vh;position:relative;overflow:hidden;background:#f4f7fa}
#app{min-width:0;min-height:0;height:100vh;display:flex;flex-direction:column}
main[data-conversation-content]{flex:1;min-height:0;min-width:0;display:flex;flex-direction:column;overflow:hidden;position:relative}
.conv-header{flex:0 0 auto;height:56px;display:flex;align-items:center;justify-content:space-between;padding:0 28px;background:#fff;border-bottom:1px solid #e1e7ee}
.conv-title{display:flex;align-items:center;gap:9px;font-size:14px;font-weight:650;letter-spacing:-.01em}
.conv-mark{width:22px;height:22px;border-radius:7px;background:#14556e;color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700}
.fixture-badge{font-size:11px;letter-spacing:.02em;color:#7b8a9c;border:1px solid #dfe6ee;background:#f8fafc;border-radius:999px;padding:3px 9px}
.chat{flex:1;min-height:0;overflow:auto;padding:30px 32px 18px}
.user-row{display:flex;justify-content:flex-end;margin:0 0 26px}
.user-bubble{max-width:72%;background:#e9f0f7;border:1px solid #dbe5ee;color:#1b2d45;border-radius:14px 14px 4px 14px;padding:10px 14px;font-size:14px;line-height:1.5}
.assistant-row{display:flex;gap:12px;align-items:flex-start;max-width:100%}
.avatar{flex:0 0 auto;width:30px;height:30px;border-radius:9px;background:#e7eef5;border:1px solid #d7e1eb;color:#14556e;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700}
.assistant-body{min-width:0;flex:1}
.assistant-meta{display:flex;align-items:baseline;gap:8px;margin:5px 0 6px}
.assistant-name{font-size:13px;font-weight:650}
.assistant-time{font-size:11px;color:#8a98aa}
.assistant-md{font-size:15px;line-height:1.68;color:#1b2b42}
.assistant-md p{margin:0 0 10px}
a{color:#12566f;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;font-weight:550}
.G5Nw3G_linkIcon{width:14px;height:14px;vertical-align:-2px;margin-right:3px;color:#12566f;flex:0 0 auto}
.composer-wrap{flex:0 0 auto;padding:10px 28px 18px}
.composer{background:#fff;border:1px solid #d7e0e9;border-radius:16px;box-shadow:0 8px 22px rgba(22,42,68,.06);padding:10px 12px}
.composer-line{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-height:28px;padding:2px 2px 4px}
#dock-A{display:contents}
.fixture-draft-text{font-size:14px;color:#42536a;white-space:pre-wrap}
[data-fixture-chip]{display:inline-flex;align-items:center;gap:7px;max-width:100%;border:1px solid #c8d7e5;border-radius:999px;background:#f2f7fb;color:#16445f;font:inherit;font-size:12.5px;font-weight:600;line-height:1.3;padding:5px 11px;cursor:pointer}
[data-fixture-chip]::before{content:"";width:7px;height:7px;border-radius:50%;background:#2b7ea2;flex:0 0 auto}
.composer-bottom{display:flex;align-items:center;justify-content:space-between;margin-top:8px}
.composer-hint{font-size:11.5px;color:#8a98aa}
.send-pill{display:inline-flex;align-items:center;justify-content:center;height:30px;padding:0 16px;border-radius:9px;background:#14556e;color:#fff;font-size:12.5px;font-weight:600}
aside[data-rightbar-col]{grid-column:2;grid-row:1;min-width:0;height:100vh;overflow:hidden;border-left:1px solid #dfe6ee;background:#fff;position:relative}
aside [data-sidebar-right-session]{height:100%}
aside [data-sidebar-right-panel]{height:100%}
aside [data-dockkit-host]{height:100%}
section[data-dockkit-pane]{height:100%;display:flex;flex-direction:column;min-height:0;margin:0}
.doc-tab{flex:0 0 auto;height:42px;display:flex;align-items:center;gap:8px;padding:0 16px;border-bottom:1px solid #e5ebf1;background:#fff;font-size:13px;color:#132039}
.doc-tab [data-sidebar-right-tab]{font-weight:600}
.doc-glyph{width:16px;height:16px;color:#728196;flex:0 0 auto}
.doc-close{margin-left:auto;color:#9aa8b8;font-size:16px;line-height:1}
.doc-scroll{flex:1;min-height:0;display:flex;flex-direction:column}
.doc-scroll>[data-textpreview-url]{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.doc-path{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 16px;border-bottom:1px solid #eef2f6;font-size:11.5px;color:#7d8b9c;background:#fbfcfd}
.doc-mode{font-size:10.5px;border:1px solid #e3e9f0;border-radius:999px;padding:2px 8px;color:#7d8b9c;white-space:nowrap}
[data-textpreview-body]{flex:1;min-height:0;position:relative;overflow:auto;padding:24px 26px 28px}
.note-md{font-size:15px;line-height:1.72;color:#1c2c43}
.note-md h2{font-size:20px;line-height:1.3;letter-spacing:-.015em;margin:0 0 14px;color:#132039}
.note-md p{margin:0 0 14px}
.note-md ul{margin:0 0 16px;padding-left:20px;color:#2a3a50}
.note-md li{margin:0 0 7px}
.note-md code{font:12.5px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;background:#f1f5f9;border:1px solid #e4eaf1;border-radius:5px;padding:1px 5px;color:#24445e}
[data-shell-overlay]{position:absolute;inset:0;pointer-events:none;z-index:10}
[data-shell-overlay]>*{pointer-events:auto}
.assistant-md code:has(> button.G5Nw3G_fileMention){font:inherit;background:transparent;border:0;border-radius:0;padding:0;color:inherit}
.assistant-md button.G5Nw3G_fileMention{display:inline-flex;align-items:center;gap:4px;border:1px solid #bfd3e3;border-radius:7px;background:#eef6fb;color:#12566f;font:600 13.5px/1.25 var(--dsw-font-family);padding:2px 8px;margin:0 1px;white-space:nowrap;cursor:pointer}
.assistant-md button.G5Nw3G_fileMention .G5Nw3G_linkIcon{width:13px;height:13px;margin:0;color:#2b7ea2;flex:0 0 auto}
.assistant-md .katex{font-size:1.05em}
.assistant-md .katex-display{margin:16px 0}
.note-md .katex{font-size:1.08em}
.note-md .katex-display{margin:18px 0;padding:2px 0}
.dic-selection{box-shadow:0 6px 18px rgba(22,42,68,.16)}
.dic-editor{box-shadow:0 18px 48px rgba(22,42,68,.24)}
.fixture-draft-text{max-width:100%;overflow-wrap:anywhere}
`;
const docGlyph = '<svg class="doc-glyph" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M4 1.75h5.1L12.5 5.1v9.15H4z"></path><path d="M9 1.75v3.5h3.5M6 8.2h4.5M6 10.7h3.2"></path></svg>';

const fixtureHtml = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="color-scheme" content="light">
<link rel="icon" href="data:,">
<title>INT-007 synthetic math + file-chip fixture</title>
<style>${CSS}</style>
<style>${KATEX_CSS}</style>
</head><body>
<div id="shell">
  <div id="app">
    <main data-conversation-content data-conversation-session="A">
      <header class="conv-header">
        <div class="conv-title"><span class="conv-mark" aria-hidden="true">D</span><span>Math &amp; notes review</span></div>
        <span class="fixture-badge">Synthetic fixture</span>
      </header>
      <div class="chat">
        <div class="user-row"><div class="user-bubble">Can you check the math in notes.md before I publish?</div></div>
        <section id="assistant-row" class="assistant-row" data-chat-flow-kind="assistant-step" data-chat-node-key="A-done">
          <div class="avatar" aria-hidden="true">D</div>
          <div class="assistant-body">
            <div class="assistant-meta"><span class="assistant-name">Assistant</span><span class="assistant-time">now</span></div>
            <div class="G5Nw3G_markdown assistant-md" id="assistant-markdown">
              ${assistantBody}
            </div>
          </div>
        </section>
      </div>
      <div class="composer-wrap">
        <div class="composer">
          <div id="composer-line" class="composer-line"><div id="dock-A"></div></div>
          <div class="composer-bottom">
            <span class="composer-hint">Synthetic fixture · Comments are sent together with your next message.</span>
            <span class="send-pill">Send</span>
          </div>
        </div>
      </div>
    </main>
  </div>
  <aside data-rightbar-col>
    <div data-sidebar-right-session="A">
      <div data-sidebar-right-session="A" data-sidebar-right-panel="push" data-sidebar-right-open>
        <div data-dockkit-host="dock">
          <section id="md-notes" data-dockkit-pane="md-notes" data-dockkit-content="tab-md-notes">
            <div class="doc-tab" role="tab" aria-selected="true" data-dockkit-tab="tab-md-notes">
              ${docGlyph}
              <span data-sidebar-right-tab="tab-md-notes" data-sidebar-right-occurrence="occ-md-notes">notes.md</span>
              <span class="doc-close" aria-hidden="true">&times;</span>
            </div>
            <div class="doc-scroll" data-sidebar-right-tab="tab-md-notes" data-sidebar-right-occurrence="occ-md-notes">
              <div data-document-preview="@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown" data-textpreview-url="dsh-resource://file/session/A/docs/notes.md">
                <div class="doc-path"><span data-textpreview-path data-path-label title="docs/notes.md">docs/notes.md</span><span class="doc-mode">Markdown</span></div>
                <div data-textpreview-content>
                  <div data-textpreview-body>
                    <div data-document-markdown>
                    <div class="G5Nw3G_markdown note-md" id="md-notes-root">
                      ${previewBody}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  </aside>
  <div data-shell-overlay></div>
  <div hidden data-conversation-content data-conversation-session="B"><div id="dock-B"></div></div>
</div>
<script src="/fixture-host.js"></script>
<script src="/inline-comments.js"></script>
<script>fixture.mount({A:['Can you check the math in notes.md before I publish? '],B:['B general feedback']});</script>
</body></html>`;

// --- Fixture host, copied from the reviewer harness, with a draft-text stand-in for the composer ------
function fixtureHostBody(React, createPortal, createRoot) {
  const host = window.fixture = { sessions: {}, slots: new Map(), effects: [], roots: [], imports: [], sends: [] };
  const requireThat = (ok, detail) => { if (!ok) throw Error('fixture: ' + detail); };
  const submit = (...args) => { host.sends.push(args.length); throw Error('No submit in fixture'); };
  const t = (key, args = {}) => host.strings[key].replace(/\{(\w+)\}/g, (_, k) => String(args[k]));
  const chars = (pieces) => pieces.flatMap((piece) => typeof piece === 'string' ? piece.split('') : [piece]);
  const clipboard = (cells) => cells.map((cell) => typeof cell === 'string' ? cell : cell.clipboardText).join('');
  const compact = (units) => units.reduce((parts, unit) => {
    if (typeof unit === 'string' && typeof parts.at(-1) === 'string') parts[parts.length - 1] += unit;
    else parts.push(unit);
    return parts;
  }, []);
  function session(id, seed) {
    let cells = chars(seed);
    let rev = 10;
    let phase = 'plain';
    let snap;
    let nextId = Math.max(0, ...cells.map((cell) => cell.occurrenceId || 0)) + 1;
    const writes = [];
    const listeners = new Set();
    const attachments = ['attachment:' + id];
    const snapshot = () => {
      const occurrences = [];
      let offset = 0;
      for (const unit of cells) {
        if (typeof unit === 'string') offset++;
        else {
          occurrences.push({ ...unit, offset, length: unit.clipboardText.length });
          offset += unit.clipboardText.length;
        }
      }
      return { draft: clipboard(cells), occurrences, draftRev: rev, phase, attachments };
    };
    const notify = () => { for (const listener of listeners) listener(); };
    const update = () => { ++rev; snap = snapshot(); notify(); };
    snap = snapshot();
    const write = (kind, value, span) => {
      const { start, end, draftRev } = span;
      const removed = cells.slice(start, end);
      const accepted = draftRev === rev && Number.isInteger(start) && Number.isInteger(end) && start >= 0 && start <= end && end <= cells.length
        && (kind === 'text' || phase === 'plain' || phase === 'claimed');
      writes.push({ kind, value, span: { ...span }, target: clipboard(removed), targets: removed.filter((cell) => typeof cell !== 'string').map((cell) => cell.occurrenceId), accepted, beforeRev: rev, beforeCount: snap.occurrences.length });
      if (!accepted) return false;
      const next = kind === 'text' ? value.split('') : [{ ...value, occurrenceId: nextId++ }, ...(cells[end] === ' ' ? [] : [' '])];
      cells.splice(start, end - start, ...next);
      update();
      return true;
    };
    const inputActions = { insertText: (text, span) => write('text', text, span), send: submit, submit };
    const facade = { state: { getSnapshot: () => snap }, insertReference: (ref, span) => write('reference', ref, span), focus() {}, send: submit, submit };
    const scope = {
      sessionId: id,
      get(name) {
        requireThat(name === 'conversation', 'unexpected session capability ' + name);
        return { input: { for(target) { requireThat(target === scope, 'wrong scope'); return facade; } }, send: submit, submit };
      },
    };
    const nodes = new Map(['done', 'running'].map((status) => [id + '-' + status, { kind: 'assistant-step', data: { status, finalNode: { messageId: id + '-message', seq: 12.125 } } }]));
    const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
    return {
      scope, writes, read: () => snap, parts: () => compact(cells),
      props: { sessionId: id, t, inputActions, useChat: (selector) => selector({ nodes }), useInput: (selector) => selector(React.useSyncExternalStore(subscribe, () => snap)) },
    };
  }
  function FixtureChips({ sessionId, useInput }) {
    return useInput((state) => state.occurrences).map(({ source, ref, occurrenceId, label }) => React.createElement('button', {
      key: occurrenceId, type: 'button', 'data-fixture-chip': source, 'data-fixture-occurrence': occurrenceId,
      onClick: () => {
        const ok = host.source?.name === source && host.source.openReference({ sessionId }, { ref });
        host.chipActivation = { sessionId, ref, occurrenceId, ok };
      },
    }, label));
  }
  function ComposerDraft({ useInput }) {
    const state = useInput((value) => value);
    let readable = '';
    let cursor = 0;
    for (const item of [...state.occurrences].sort((a, b) => a.offset - b.offset)) {
      if (item.offset > cursor) readable += state.draft.slice(cursor, item.offset);
      cursor = Math.max(cursor, item.offset + item.length);
    }
    if (cursor < state.draft.length) readable += state.draft.slice(cursor);
    return React.createElement('span', { className: 'fixture-draft-text' }, readable.trim() || '\u00a0');
  }
  host.registration = () => ({ id: host.pluginId, source: host.source?.name, slots: [...host.slots.keys()], imports: host.imports, react: React.version });
  window.__ModuleLoader__ = {
    load({ id, factory }) {
      requireThat(id === '@rohanawhad/dsh-inline-comments', 'wrong client id ' + id);
      host.pluginId = id;
      host.plugin = factory((name) => {
        requireThat(name === 'react', 'unexpected client import ' + name);
        host.imports.push(name);
        return React;
      });
    },
  };
  host.mount = ({ A = ['Draft before. '], B = ['B general feedback'] } = {}) => {
    requireThat(host.roots.length === 0, 'double mount');
    for (const [id, parts] of Object.entries({ A, B })) host.sessions[id] = session(id, parts);
    const info = (id) => ({ id, sessionId: id, cwd: '/fixture/project', cwdPath: '/fixture/project', workingDirectory: '/fixture/project', directory: '/fixture/project', root: '/fixture/project', worktreeRoot: '/fixture/project' });
    host.catalog = { byId: { A: info('A'), B: info('B') }, activeId: 'A' };
    host.plugin.apply({
      sessions: { scope: (id) => host.sessions[id]?.scope, list: { getSnapshot: () => host.catalog } },
      effect(setup) { host.effects.push(setup()); },
      locale: { bind: () => t, register(ns, dictionaries) { host.strings = dictionaries.en; return () => { host.strings = {}; }; } },
      inputTriggers: { registerSource(source) { requireThat(!host.source, 'duplicate source'); host.source = source; return () => { host.source = null; }; } },
      slots: {
        inject(name, setup) { host.effects.push(setup()); },
        register({ name, id }, view) {
          requireThat(!host.slots.has(name) && id === 'dsh-inline-comments', 'wrong slot registration');
          host.slots.set(name, view);
          return () => host.slots.delete(name);
        },
      },
      send: submit, submit,
    });
    const render = (name, el, props) => {
      const root = createRoot(el);
      const view = React.createElement(host.slots.get(name), props);
      root.render(name === 'conversation.input.dock'
        ? React.createElement(React.Fragment, null, view, createPortal(
          React.createElement(React.Fragment, null,
            React.createElement(ComposerDraft, props),
            React.createElement(FixtureChips, props)),
          el.parentElement))
        : view);
      host.roots.push(root);
    };
    render('shell.overlay', document.querySelector('[data-shell-overlay]'), { t });
    for (const id of ['A', 'B']) render('conversation.input.dock', document.querySelector('#dock-' + id), host.sessions[id].props);
  };
  host.dispose = () => {
    for (const off of host.effects.splice(0).reverse()) off();
    for (const root of host.roots.splice(0)) root.unmount();
    return { A: host.sessions.A.parts(), B: host.sessions.B.parts(), source: host.source?.name ?? null, slots: host.slots.size, roots: host.roots.length, sends: host.sends.length };
  };
}

// --- Browser-side selection helpers (reused patterns from the reviewer harness) -------------------------
function installHelpers() {
  const nodesOf = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let full = '';
    let node;
    while ((node = walker.nextNode())) {
      nodes.push({ node, start: full.length });
      full += node.data;
    }
    return { nodes, full };
  };
  const points = ({ selector, text, occurrence = 0 }) => {
    const root = document.querySelector(selector);
    if (!root) throw Error('points: missing ' + selector);
    const { nodes, full } = nodesOf(root);
    let index = -1;
    for (let i = 0; i <= occurrence; i++) {
      index = full.indexOf(text, index + 1);
      if (index < 0) throw Error('points: missing text ' + JSON.stringify(text) + ' in ' + JSON.stringify(full.slice(0, 240)));
    }
    const at = (offset, side) => {
      for (const { node, start } of nodes) {
        const stop = start + node.data.length;
        if (offset >= start && offset < stop) {
          const range = document.createRange();
          range.setStart(node, offset - start);
          range.setEnd(node, offset - start + 1);
          const box = range.getClientRects()[0] || range.getBoundingClientRect();
          if (!box || !(box.width || box.height)) throw Error('points: zero rect at ' + offset);
          return { x: side === 'start' ? box.left + box.width * 0.25 : box.left + box.width * 0.75, y: box.top + box.height / 2 };
        }
      }
      throw Error('points: offset out of range ' + offset);
    };
    return { start: at(index, 'start'), end: at(index + text.length - 1, 'end') };
  };
  window.__vis = {
    settle() { return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))); },
    clear() { getSelection().removeAllRanges(); },
    points,
    editorState() {
      const dialog = document.querySelector('[role=dialog]');
      if (!dialog) return null;
      return {
        title: dialog.querySelector('.dic-title')?.textContent ?? '',
        quote: dialog.querySelector('blockquote')?.textContent ?? null,
        source: dialog.querySelector('.dic-source')?.textContent ?? null,
        note: dialog.querySelector('#dic-comment-text')?.value ?? null,
        label: dialog.querySelector('.dic-label')?.textContent ?? null,
        hint: dialog.querySelector('.dic-hint')?.textContent ?? null,
        primary: dialog.querySelector('.dic-primary')?.textContent ?? null,
        buttons: [...dialog.querySelectorAll('button')].map((button) => button.textContent),
        ui: !!dialog.closest('[data-inline-comments-ui]'),
        scrim: !!dialog.closest('.dic-scrim[popover]'),
        rect: (() => { const r = dialog.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; })(),
        rect: (() => { const r = dialog.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; })(),
      };
    },
    popupState() {
      const popup = document.querySelector('.dic-selection');
      if (!popup) return null;
      const rect = popup.getBoundingClientRect();
      const button = popup.querySelector('button');
      return {
        count: document.querySelectorAll('.dic-selection').length,
        buttonCount: popup.querySelectorAll('button').length,
        buttonText: button ? button.textContent : null,
        rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
        inViewport: rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight,
        visible: rect.width > 0 && rect.height > 0,
      };
    },
  };
}

// --- Build the browser fixture host ----------------------------------------------------------------
const depsDir = mkdtempSync(join(OUT, '.deps-'));
const npm = spawnSync('npm', ['--prefix', depsDir, 'install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock', 'react@19.2.8', 'react-dom@19.2.8'], {
  encoding: 'utf8',
  env: { ...process.env, npm_config_offline: 'true', npm_config_audit: 'false', npm_config_fund: 'false' },
});
assert.equal(npm.status, 0, 'offline React fixture install must succeed:\n' + npm.stdout + npm.stderr);
const reactVersion = JSON.parse(readFileSync(join(depsDir, 'node_modules/react/package.json'), 'utf8')).version;
assert.equal(reactVersion, '19.2.8');
const hostEntry = [
  "import * as React from 'react';",
  "import { createPortal } from 'react-dom';",
  "import { createRoot } from 'react-dom/client';",
  `(${fixtureHostBody.toString()})(React, createPortal, createRoot);`,
].join('\n');
const hostBundle = (await build({
  stdin: { contents: hostEntry, resolveDir: ROOT, loader: 'js' },
  bundle: true, write: false, format: 'iife', platform: 'browser', target: 'chrome120',
  nodePaths: [join(depsDir, 'node_modules')], define: { 'process.env.NODE_ENV': '"production"' },
})).outputFiles[0].contents;

// --- Browser + offline fixture opener ---------------------------------------------------------------
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: [
    '--enable-automation', '--disable-background-networking', '--disable-component-update', '--disable-sync',
    '--disable-default-apps', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--no-first-run',
    '--host-resolver-rules=MAP * ~NOTFOUND',
  ],
});
const chromeVersion = await browser.version();
const auditChunks = [];
let videoPath = null;
let videoWorkDir = null;

async function openFixture(label, { record = false } = {}) {
  const audit = { label, requests: [], unexpected: [], failed: [], sockets: [], errors: [], console: [] };
  const options = {
    viewport: VIEWPORT, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block', offline: true,
  };
  if (record) {
    videoWorkDir = mkdtempSync(join(OUT, '.video-'));
    options.recordVideo = { dir: videoWorkDir, size: VIEWPORT };
  }
  const context = await browser.newContext(options);
  const routes = new Map([
    ['/', ['text/html; charset=utf-8', fixtureHtml]],
    ['/fixture-host.js', ['application/javascript; charset=utf-8', Buffer.from(hostBundle)]],
    ['/inline-comments.js', ['application/javascript; charset=utf-8', clientBytes]],
  ]);
  await context.route('**/*', (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();
    const allowed = request.method() === 'GET' && url.origin === ORIGIN && !url.search && routes.get(url.pathname);
    if (!allowed) {
      audit.unexpected.push([request.method(), url.origin, url.pathname]);
      return route.abort('blockedbyclient');
    }
    audit.requests.push(url.pathname);
    return route.fulfill({ status: 200, contentType: allowed[0], body: allowed[1] });
  });
  await context.routeWebSocket('**/*', (ws) => {
    audit.sockets.push(new URL(ws.url()).origin);
    ws.close();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', (error) => audit.errors.push(error.stack ?? error.message));
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type())) audit.console.push({ type: message.type(), msg: message.text() });
  });
  page.on('requestfailed', (request) => {
    const url = new URL(request.url());
    audit.failed.push([url.pathname, request.failure()?.errorText]);
  });
  await page.goto(ORIGIN + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.fixture?.plugin);
  await page.addScriptTag({ content: `(${installHelpers.toString()})();` });
  return { page, context, audit, label };
}

const closeFixture = async (fixture) => {
  const before = await fixture.page.evaluate(() => ({
    sends: window.fixture.sends.length,
    registration: window.fixture.registration(),
    selection: getSelection().toString(),
  })).catch(() => null);
  await fixture.context.close();
  fixture.audit.sends = before?.sends ?? 0;
  fixture.audit.registration = before?.registration ?? null;
  auditChunks.push(fixture.audit);
  assert.deepEqual(fixture.audit.unexpected, [], fixture.label + ': unexpected requests');
  assert.deepEqual(fixture.audit.failed, [], fixture.label + ': failed requests');
  assert.deepEqual(fixture.audit.sockets, [], fixture.label + ': unexpected websockets');
  assert.deepEqual(fixture.audit.errors, [], fixture.label + ': page errors');
  assert.deepEqual(fixture.audit.console, [], fixture.label + ': console warnings/errors');
  assert.equal(fixture.audit.sends, 0, fixture.label + ': no Send may occur');
  for (const path of ['/', '/fixture-host.js', '/inline-comments.js']) {
    assert.ok(fixture.audit.requests.includes(path), fixture.label + ': missing fixture request ' + path);
  }
  return before;
};

const settle = (page) => page.evaluate(() => window.__vis.settle());
const hold = (page, ms) => page.waitForTimeout(ms);

async function dragText(page, { selector, text, occurrence = 0 }) {
  const points = await page.evaluate(({ selector, text, occurrence }) => window.__vis.points({ selector, text, occurrence }), { selector, text, occurrence });
  await page.mouse.move(points.start.x, points.start.y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) {
    await page.mouse.move(points.start.x + (points.end.x - points.start.x) * i / 6, points.start.y + (points.end.y - points.start.y) * i / 6);
  }
  await page.mouse.up();
  await settle(page);
  return page.evaluate(() => getSelection().toString());
}

async function waitForAdd(page, expected = 1) {
  await page.waitForFunction((count) => document.querySelectorAll('.dic-selection button').length === count, expected, { timeout: 4000 }).catch(() => {});
  const count = await page.locator('.dic-selection button').count();
  assert.equal(count, expected, 'Add button count');
}

async function fixtureState(page) {
  return page.evaluate(() => ({
    writes: window.fixture.sessions.A.writes.map((write) => ({ kind: write.kind, accepted: write.accepted, target: write.target, value: write.value, span: write.span })),
    count: window.fixture.sessions.A.writes.length,
    draft: window.fixture.sessions.A.read().draft,
    occurrences: window.fixture.sessions.A.read().occurrences.map((item) => ({ source: item.source, ref: item.ref, offset: item.offset, length: item.length, occurrenceId: item.occurrenceId })),
    sends: window.fixture.sends.length,
    chips: [...document.querySelectorAll('[data-fixture-chip]')].map((el) => ({ label: el.textContent, occurrence: el.getAttribute('data-fixture-occurrence'), source: el.getAttribute('data-fixture-chip') })),
  }));
}

async function openEditor(page) {
  const baseline = await fixtureState(page);
  await page.locator('.dic-selection button').click();
  await page.getByRole('dialog').waitFor({ state: 'visible' });
  await settle(page);
  await hold(page, 220);
  const editor = await page.evaluate(() => window.__vis.editorState());
  assert.ok(editor, 'editor must be present');
  assert.equal(editor.ui, true, 'real plugin UI');
  assert.equal(editor.scrim, true, 'real plugin scrim');
  assert.ok(editor.rect.left >= 0 && editor.rect.top >= 0 && editor.rect.right <= VIEWPORT.width && editor.rect.bottom <= VIEWPORT.height, 'editor must be in viewport: ' + JSON.stringify(editor.rect));
  const after = await fixtureState(page);
  assert.equal(after.count, baseline.count, 'opening the editor writes nothing');
  assert.equal(after.draft, baseline.draft, 'opening the editor leaves the draft unchanged');
  assert.equal(after.sends, 0, 'opening the editor sends nothing');
  return { editor, baseline, after };
}

async function typeNoteAndSave(page, note) {
  await page.locator('#dic-comment-text').pressSequentially(note, { delay: 28 });
  assert.equal(await page.locator('#dic-comment-text').inputValue(), note, 'typed note');
  const beforeClick = await fixtureState(page);
  assert.equal(beforeClick.count, 0, 'zero writes before Save click');
  assert.equal(beforeClick.sends, 0, 'zero sends before Save click');
  await page.locator('[role=dialog] .dic-primary').click();
  await page.getByRole('dialog').waitFor({ state: 'detached' }).catch(() => {});
  await settle(page);
  await hold(page, 220);
  const after = await fixtureState(page);
  assert.equal(after.sends, 0, 'Save never sends');
  return { beforeClick, after };
}

async function shot(page, name) {
  await settle(page);
  await hold(page, 260);
  await page.screenshot({ path: join(OUT, name), fullPage: false, animations: 'disabled' });
  assert.ok(existsSync(join(OUT, name)), 'screenshot must exist: ' + name);
}

async function dragSpan(page, { selector, from, to, fromOccurrence = 0, toOccurrence = 0 }) {
  const start = await page.evaluate((args) => window.__vis.points(args).start, { selector, text: from, occurrence: fromOccurrence });
  const end = await page.evaluate((args) => window.__vis.points(args).end, { selector, text: to, occurrence: toOccurrence });
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) {
    await page.mouse.move(start.x + (end.x - start.x) * i / 8, start.y + (end.y - start.y) * i / 8);
    await hold(page, 12);
  }
  await page.mouse.up();
  await settle(page);
  return page.evaluate(() => getSelection().toString());
}

const checks = {};

// === 1. Assistant rendered math flow (also the walkthrough video) ====================================
{
  const fixture = await openFixture('assistant-math', { record: true });
  const { page } = fixture;
  try {
    await hold(page, 900);
    assert.equal(await page.locator('[data-fixture-chip]').count(), 0, 'fresh composer has no chip');
    const selected = await dragSpan(page, { selector: '#assistant-p', from: 'DEC-132', to: 'for details.' });
    assert.ok(selected && selected.length > 0, 'real pointer drag selects across rendered links and chips: ' + JSON.stringify(selected));
    await waitForAdd(page);
    const popup = await page.evaluate(() => window.__vis.popupState());
    assert.ok(popup && popup.visible && popup.inViewport, 'Add tooltip visible in viewport');
    assert.equal(popup.count, 1, 'exactly one Add popup');
    assert.equal(popup.buttonCount, 1, 'exactly one Add button');
    assert.equal(popup.buttonText, 'Add comment');
    assert.equal(await page.locator('[role=dialog]').count(), 0, 'no editor before Add');
    await shot(page, 'selection-add.png');
    checks.selection = selected;
    checks.selectionAdd = { tooltip: popup.buttonText, inViewport: popup.inViewport };

    const opened = await openEditor(page);
    assert.equal(opened.editor.title, 'Comment on selection');
    assert.equal(opened.editor.quote, selected.trim(), 'editor shows the exact native quote');
    assert.equal(opened.editor.source, null, 'assistant selection has no sidebar source');
    assert.equal(opened.editor.primary, 'Add comment');
    await shot(page, 'selection-editor.png');
    checks.selectionEditor = { quote: opened.editor.quote, title: opened.editor.title, source: opened.editor.source };

    const note = 'Clarify the squared term.';
    const saved = await typeNoteAndSave(page, note);
    assert.equal(saved.after.count, 1, 'Save writes exactly once');
    assert.equal(saved.after.writes[0].kind, 'reference');
    assert.equal(saved.after.writes[0].accepted, true, 'Save write accepted');
    assert.equal(saved.after.occurrences.length, 1, 'one draft occurrence');
    assert.equal(saved.after.chips.length, 1, 'native draft chip inserted');
    assert.equal(saved.after.chips[0].label, 'Comment: ' + note);
    assert.equal(saved.after.chips[0].source, 'dsh-inline-comments');
    assert.ok(saved.after.draft.includes('Can you check the math in notes.md before I publish?'), 'composer draft preserved');
    const ref = saved.after.writes[0].value.ref;
    assert.ok(ref.includes('<quote>' + selected.trim().replaceAll('&','&amp;') + '</quote>'), 'saved quote is exact');
    assert.ok(ref.includes('<comment>' + note + '</comment>'), 'saved note');
    assert.ok(ref.includes('message-id="A-message"') && ref.includes('seq="12.125"'), 'assistant message/sequence attribution retained');
    checks.selectionSaved = { chip: saved.after.chips[0].label, chips: saved.after.chips.length, writes: saved.after.count, sends: saved.after.sends };
    await shot(page, 'selection-saved.png');

    await page.locator('[data-fixture-chip]').first().click();
    await page.getByRole('dialog').waitFor({ state: 'visible' });
    await settle(page);
    await hold(page, 240);
    const reopened = await page.evaluate(() => window.__vis.editorState());
    assert.equal(reopened.title, 'Edit comment');
    assert.equal(reopened.quote, selected.trim());
    assert.equal(reopened.note, note);
    assert.equal(reopened.primary, 'Save comment');
    await shot(page, 'selection-reopened.png');
    checks.selectionReopened = { title: reopened.title, quote: reopened.quote, note: reopened.note };
    await hold(page, 700);

    const beforeClose = await page.evaluate(() => ({
      sends: window.fixture.sends.length,
      registration: window.fixture.registration(),
    }));
    const video = page.video();
    await fixture.context.close();
    videoPath = video ? await video.path() : null;
    fixture.audit.sends = beforeClose.sends;
    fixture.audit.registration = beforeClose.registration;
    auditChunks.push(fixture.audit);
    assert.deepEqual(fixture.audit.unexpected, [], 'assistant math: unexpected requests');
    assert.deepEqual(fixture.audit.failed, [], 'assistant math: failed requests');
    assert.deepEqual(fixture.audit.sockets, [], 'assistant math: websockets');
    assert.deepEqual(fixture.audit.errors, [], 'assistant math: page errors');
    assert.deepEqual(fixture.audit.console, [], 'assistant math: console warnings/errors');
    assert.equal(fixture.audit.sends, 0, 'assistant math: no Send');
    for (const path of ['/', '/fixture-host.js', '/inline-comments.js']) assert.ok(fixture.audit.requests.includes(path), 'assistant math: missing request ' + path);
    assert.ok(videoPath && existsSync(videoPath), 'walkthrough video recorded');
  } catch (error) {
    await fixture.context.close().catch(() => {});
    throw error;
  }
}

// === 2. Assistant file-path chip flow (fresh fixture) ================================================
{
  const fixture = await openFixture('assistant-chip');
  const { page } = fixture;
  try {
    await hold(page, 500);
    const selected = await dragSpan(page, { selector: '#assistant-p', from: 'review:', to: 'for details.' });
    assert.ok(selected && selected.includes('gateway.py') && selected.includes('INT-027'), 'real pointer drag selects across the file chips: ' + JSON.stringify(selected));
    await waitForAdd(page);
    const popup = await page.evaluate(() => window.__vis.popupState());
    assert.ok(popup && popup.visible && popup.inViewport, 'Add tooltip visible in viewport');
    assert.equal(popup.count, 1, 'exactly one Add popup');
    assert.equal(popup.buttonCount, 1, 'exactly one Add button');
    assert.equal(popup.buttonText, 'Add comment');
    assert.equal(await page.locator('[role=dialog]').count(), 0, 'no editor before Add');
    await shot(page, 'chip-add.png');
    checks.chipSelection = selected;
    checks.chipAdd = { tooltip: popup.buttonText, inViewport: popup.inViewport };

    const opened = await openEditor(page);
    assert.equal(opened.editor.title, 'Comment on selection');
    assert.equal(opened.editor.quote, selected.trim(), 'editor shows the chip label text');
    assert.equal(opened.editor.source, null, 'assistant selection has no sidebar source');
    assert.equal(opened.editor.primary, 'Add comment');
    await shot(page, 'chip-editor.png');
    checks.chipEditor = { quote: opened.editor.quote, title: opened.editor.title, source: opened.editor.source };

    await closeFixture(fixture);
  } catch (error) {
    await fixture.context.close().catch(() => {});
    throw error;
  }
}

// === 3. Rendered Markdown sidebar preview math flow (fresh fixture) ===================================
{
  const fixture = await openFixture('preview-math');
  const { page } = fixture;
  try {
    await hold(page, 500);
    const selected = await dragSpan(page, { selector: '#notes-p', from: 'Preview', to: 'for details.' });
    assert.ok(selected && selected.length > 0, 'real pointer drag selects across preview links: ' + JSON.stringify(selected));
    await waitForAdd(page);
    const popup = await page.evaluate(() => window.__vis.popupState());
    assert.ok(popup && popup.visible && popup.inViewport, 'Add tooltip visible in viewport');
    assert.equal(popup.count, 1, 'exactly one Add popup');
    assert.equal(popup.buttonCount, 1, 'exactly one Add button');
    assert.equal(popup.buttonText, 'Add comment');
    assert.equal(await page.locator('[role=dialog]').count(), 0, 'no editor before Add');
    await shot(page, 'preview-selection-add.png');
    checks.previewSelection = selected;
    checks.previewAdd = { tooltip: popup.buttonText, inViewport: popup.inViewport };

    const opened = await openEditor(page);
    assert.equal(opened.editor.title, 'Comment on selection');
    assert.equal(opened.editor.quote, selected.trim(), 'editor shows the exact preview quote');
    assert.equal(opened.editor.source, 'Source: notes.md', 'filename-only Source line');
    assert.equal(opened.editor.primary, 'Add comment');
    await shot(page, 'preview-selection-editor.png');
    checks.previewEditor = { quote: opened.editor.quote, source: opened.editor.source, title: opened.editor.title };

    await closeFixture(fixture);
  } catch (error) {
    await fixture.context.close().catch(() => {});
    throw error;
  }
}

// === 3. Finalize browser + video =====================================================================
await browser.close();
rmSync(depsDir, { recursive: true, force: true });

assert.ok(videoPath && existsSync(videoPath), 'recorded video path must exist after close');
const webmOut = join(OUT, 'walkthrough.webm');
copyFileSync(videoPath, webmOut);
if (videoWorkDir) rmSync(videoWorkDir, { recursive: true, force: true });

let videoArtifact = 'walkthrough.webm';
let videoEncoding = 'webm';
const ffmpegAvailable = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' }).status === 0;
if (ffmpegAvailable) {
  const mp4Out = join(OUT, 'walkthrough.mp4');
  const convert = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webmOut, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-preset', 'medium', '-movflags', '+faststart', mp4Out], { encoding: 'utf8' });
  if (convert.status === 0 && existsSync(mp4Out)) {
    videoArtifact = 'walkthrough.mp4';
    videoEncoding = 'h264/mp4 (converted from Playwright webm with ffmpeg)';
    unlinkSync(webmOut);
  } else {
    console.error('ffmpeg conversion failed; keeping walkthrough.webm\n' + convert.stdout + convert.stderr);
  }
} else {
  console.log('ffmpeg not available; keeping walkthrough.webm');
}

// === 5. Manifest ====================================================================================
const artifactNames = [
  'selection-add.png', 'selection-editor.png', 'selection-saved.png', 'selection-reopened.png',
  'chip-add.png', 'chip-editor.png',
  'preview-selection-add.png', 'preview-selection-editor.png',
  videoArtifact, 'visual.mjs',
];
const artifacts = artifactNames.map((name) => {
  const bytes = readFileSync(join(OUT, name));
  return { name, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
});
const manifest = {
  title: 'INT-007 rendered link and file-path chip comments — synthetic visual evidence',
  intent: 'INT-007',
  sessionId: SESSION_ID,
  synthetic: true,
  generatedAt: new Date().toISOString(),
  offline: true,
  network: 'No live server/network; pages loaded from route-fulfilled ' + ORIGIN + '; context offline + serviceWorkers blocked',
  worktree: ROOT,
  sealedClientSha256: SEALED_CLIENT_SHA256,
  plugin: { file: 'client.js', sha256: clientSha, sealedSha256: SEALED_CLIENT_SHA256, branch, head },
  harness: { file: HARNESS_FILE, sha256: harnessSha, mode: 'read-only reuse for fixture host, selection helpers, pinned math DOM and file-chip shapes' },
  pins: {
    file: PIN_FILE,
    verified: pinOk.length,
    mathDom: {
      inline: 'x^2 | display=false',
      display: 'x^2 | display=true',
      fraction: '\\frac{1}{2} | display=false',
    },
  },
  environment: {
    node: process.version, chrome: chromeVersion, playwright: playwrightVersion, react: reactVersion,
    viewport: VIEWPORT, deviceScaleFactor: 1,
    chromeArgs: 'headless, background networking/sync/component update disabled, host resolver MAP * ~NOTFOUND; network-outbound denied by sandbox-exec',
  },
  fixture: {
    origin: ORIGIN,
    harness: 'logs/hai-build-loop/INT-007-shapes.test.mjs (read-only): assistant-step row, sidebar Markdown owner chain, real plugin overlay/dock, selection points drag helper, pinned KaTeX post-React shapes, DSH 0.3 link/chip DOM',
    content: 'Synthetic prose only: assistant rendered link and file-path chips; preview rendered links and math; no private or live data',
    composerChip: 'Host fixture renders the native reference chip inserted by the plugin and readable draft text; it is a fixture stand-in, not the full DSH app',
    katex: 'Pinned KaTeX 0.18.7 post-React DOM; layout/typography CSS from local KaTeX stylesheet rules; KaTeX font binaries are not bundled, so math glyphs fall back to local serif',
    video: 'Assistant rendered link and chip flow only; recorded with Playwright context recordVideo',
  },
  checks: {
    ...checks,
    addTooltip: { assistantMath: 'Add comment', assistantChip: 'Add comment', previewMath: 'Add comment' },
    pluginState: 'real built plugin (client.js) mounted via window.__ModuleLoader__; plugin UI rendered by its own overlay/dock slots',
    save: 'assistant math flow Save wrote one native reference chip; reopening the chip showed "Edit comment"; preview flow covers Add + editor only',
    sends: 0, unexpectedRequests: 0, failedRequests: 0, websockets: 0, pageErrors: 0, consoleWarningsErrors: 0,
  },
  video: { file: videoArtifact, encoding: videoEncoding },
  artifacts,
};
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

const manifestBytes = readFileSync(join(OUT, 'manifest.json'));
console.log('VISUAL_EVIDENCE_OK');
console.log(JSON.stringify({
  out: OUT,
  script: join(OUT, 'visual.mjs'),
  clientSha,
  sealedClientSha256: SEALED_CLIENT_SHA256,
  video: videoArtifact,
  viewport: VIEWPORT,
  chrome: chromeVersion,
  node: process.version,
  playwright: playwrightVersion,
  manifestSha256: createHash('sha256').update(manifestBytes).digest('hex'),
  artifacts: [
    ...artifacts,
    { name: 'manifest.json', bytes: manifestBytes.length, sha256: createHash('sha256').update(manifestBytes).digest('hex') },
  ],
  checks,
  audits: auditChunks.map((chunk) => ({ label: chunk.label, requests: chunk.requests, unexpected: chunk.unexpected, failed: chunk.failed, sockets: chunk.sockets, errors: chunk.errors, console: chunk.console, sends: chunk.sends })),
}, null, 2));
