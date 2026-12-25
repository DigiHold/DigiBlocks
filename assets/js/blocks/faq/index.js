(()=>{var{__:t,_x:Ht}=window.wp.i18n,{useBlockProps:Mt,RichText:Ve,InspectorControls:Pt,PanelColorSettings:j}=window.wp.blockEditor,{TextControl:ue,SelectControl:Q,RangeControl:ye,ToggleControl:ge,Button:te,Tooltip:be,TabPanel:Ye,__experimentalToggleGroupControl:Xe,__experimentalToggleGroupControlOption:pe}=window.wp.components,{useState:qe,useEffect:Ce,useRef:Ot}=window.wp.element,{useBlockId:Dt,getDimensionCSS:q,animations:Se,animationPreview:je}=digi.utils,{tabIcons:_e}=digi.icons,{ResponsiveControl:Ee,ResponsiveRangeControl:We,DimensionControl:fe,TypographyControl:Ge,BoxShadowControl:It,CustomTabPanel:Ft,TabPanelBody:$,TransformControl:At}=digi.components,Qt=({attributes:oe,setAttributes:l,clientId:L})=>{let{id:i,anchor:ee,visibility:S,customClasses:re,items:g,titleColor:ie,titleHoverColor:x,titleActiveColor:y,backgroundColor:E,backgroundHoverColor:P,backgroundActiveColor:O,contentColor:ce,contentBackgroundColor:D,borderColor:N,borderHoverColor:T,borderRadius:u,borderWidth:W,borderStyle:_,boxShadow:I,boxShadowHover:F,padding:R,margin:de,titleTypography:m,contentTypography:v,iconPosition:Te,iconColor:Be,iconHoverColor:me,iconActiveColor:ze,iconSize:G,animation:B,animationDuration:ve,animationDelay:he,allowMultipleOpen:ke,iconType:He,titleTag:Ke,questionPrefix:le,questionPrefixColor:xe,answerPrefix:ae,answerPrefixColor:$e,layout:U,itemsSpacing:Z,schemaType:et,schemaName:tt,position:ne,horizontalOrientation:Me,horizontalOffset:z,verticalOrientation:Pe,verticalOffset:H,zIndex:se,transform:we,transformHover:V}=oe;Dt(i,L,l);let p=(e,o)=>{if(!e||typeof e!="object")return null;let n=r=>r===""||r===void 0||r===null?!0:typeof r=="object"&&r!==null?r.value===""||r.value===void 0||r.value===null:!1;return o==="mobile"?n(e.mobile)?n(e.tablet)?e.desktop:e.tablet:e.mobile:o==="tablet"?n(e.tablet)?e.desktop:e.tablet:e.desktop},[Oe,ot]=qe(()=>{if(window.digi.uiState){let e=window.digi.uiState.getActiveTab(L);if(e)return e}return"options"}),[Y,it]=qe(window.digi.responsiveState.activeDevice),[Yt,Xt]=qe(!1);Ce(()=>window.digi.responsiveState.subscribe(o=>{it(o)}),[]),Ce(()=>{if(g&&g.length>0){let e=g.map((o,n)=>o.id?o:{...o,id:`faq-item-${L.substr(0,8)}-${n}`});JSON.stringify(e)!==JSON.stringify(g)&&l({items:e})}},[L,g,l]);let De=Ot(null);Ce(()=>{if(B&&B!=="none"){let e=setTimeout(()=>{je(i,B,Se,De,ve,he)},100);return()=>clearTimeout(e)}},[B]);let lt=()=>{je(i,B,Se,De,ve,he)},at=[{label:t("Default","digiblocks"),value:"default"},{label:t("None","digiblocks"),value:"none"},{label:t("Solid","digiblocks"),value:"solid"},{label:t("Dotted","digiblocks"),value:"dotted"},{label:t("Dashed","digiblocks"),value:"dashed"},{label:t("Double","digiblocks"),value:"double"},{label:t("Groove","digiblocks"),value:"groove"},{label:t("Inset","digiblocks"),value:"inset"},{label:t("Outset","digiblocks"),value:"outset"},{label:t("Ridge","digiblocks"),value:"ridge"}],nt=[{label:Ht("None","animation","digiblocks"),value:"none"},...Object.keys(Se).map(e=>({label:e.replace(/-/g," ").replace(/\b\w/g,o=>o.toUpperCase()),value:e}))],st=[{label:t("Plus/Minus","digiblocks"),value:"plusMinus"},{label:t("Arrow","digiblocks"),value:"arrow"},{label:t("Chevron","digiblocks"),value:"chevron"},{label:t("Triangle","digiblocks"),value:"triangle"},{label:t("Circle Plus/Minus","digiblocks"),value:"circlePlusMinus"}],rt=[{label:t("Right","digiblocks"),value:"right"},{label:t("Left","digiblocks"),value:"left"}],ct=[{label:t("H2","digiblocks"),value:"h2"},{label:t("H3","digiblocks"),value:"h3"},{label:t("H4","digiblocks"),value:"h4"},{label:t("H5","digiblocks"),value:"h5"},{label:t("H6","digiblocks"),value:"h6"},{label:t("p","digiblocks"),value:"p"},{label:t("div","digiblocks"),value:"div"}],dt=[{label:t("Boxed","digiblocks"),value:"boxed"},{label:t("Classic","digiblocks"),value:"classic"},{label:t("Separated","digiblocks"),value:"separated"},{label:t("Minimalist","digiblocks"),value:"minimalist"},{label:t("Bordered","digiblocks"),value:"bordered"}],ut=[{label:t("Default FAQ Schema","digiblocks"),value:"FAQPage"},{label:t("Q&A Schema","digiblocks"),value:"QAPage"}],gt=[{name:"options",title:t("Options","digiblocks"),icon:_e.optionsIcon},{name:"style",title:t("Style","digiblocks"),icon:_e.styleIcon},{name:"advanced",title:t("Advanced","digiblocks"),icon:_e.advancedIcon}],Ie=[{name:"normal",title:t("Normal","digiblocks"),className:"digiblocks-tab-1 normal"},{name:"hover",title:t("Hover","digiblocks"),className:"digiblocks-tab-2 hover"},{name:"active",title:t("Active","digiblocks"),className:"digiblocks-tab-3 active"}],bt=()=>{let e=g.length,o={id:`faq-item-${L.substr(0,8)}-${e}`,title:t("New FAQ Question","digiblocks"),content:t("Add your answer here. Edit or remove this text inline or in the module Content settings.","digiblocks"),isOpen:!1};l({items:[...g,o]})},pt=e=>{let o=[...g];o.splice(e,1),l({items:o})},ft=e=>{let o=g[e],n=Date.now(),r={...o,id:`faq-item-${L.substr(0,8)}-${n}`,isOpen:!1},f=[...g];f.splice(e+1,0,r),l({items:f})},mt=e=>{if(e===0)return;let o=[...g],n=o[e];o.splice(e,1),o.splice(e-1,0,n),l({items:o})},vt=e=>{if(e===g.length-1)return;let o=[...g],n=o[e];o.splice(e,1),o.splice(e+1,0,n),l({items:o})},ht=e=>{let o=g.map((n,r)=>r===e?{...n,isOpen:!n.isOpen}:!ke&&r!==e&&n.isOpen?{...n,isOpen:!1}:n);l({items:o})},kt=(e,o)=>{let n=[...g];n[o].title=e,l({items:n})},xt=(e,o)=>{let n=[...g];n[o].content=e,l({items:n})},$t=(e,o=He)=>{switch(o){case"plusMinus":return e?wp.element.createElement("span",{className:"digiblocks-faq-icon-minus"},wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 16 16",width:"1em",height:"1em"},wp.element.createElement("path",{fillRule:"evenodd",d:"M2 8a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11A.5.5 0 0 1 2 8Z"}))):wp.element.createElement("span",{className:"digiblocks-faq-icon-plus"},wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 16 16",width:"1em",height:"1em"},wp.element.createElement("path",{fillRule:"evenodd",d:"M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2Z"})));case"arrow":return wp.element.createElement("span",{className:`digiblocks-faq-icon-arrow ${e?"is-open":""}`},wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 16 16",width:"1em",height:"1em"},wp.element.createElement("path",{fillRule:"evenodd",d:"M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708z"})));case"chevron":return wp.element.createElement("span",{className:`digiblocks-faq-icon-chevron ${e?"is-open":""}`},wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 16 16",width:"1em",height:"1em"},wp.element.createElement("path",{fillRule:"evenodd",d:"M1.553 6.776a.5.5 0 0 1 .67-.223L8 9.44l5.776-2.888a.5.5 0 1 1 .448.894l-6 3a.5.5 0 0 1-.448 0l-6-3a.5.5 0 0 1-.223-.67z"})));case"triangle":return wp.element.createElement("span",{className:`digiblocks-faq-icon-triangle ${e?"is-open":""}`},wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 16 16",width:"1em",height:"1em"},wp.element.createElement("path",{d:"m12.14 8.753-5.482 4.796c-.646.566-1.658.106-1.658-.753V3.204a1 1 0 0 1 1.659-.753l5.48 4.796a1 1 0 0 1 0 1.506z"})));case"circlePlusMinus":return e?wp.element.createElement("span",{className:"digiblocks-faq-icon-circle-minus"},wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 16 16",width:"1em",height:"1em"},wp.element.createElement("path",{d:"M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"}),wp.element.createElement("path",{d:"M4 8a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7A.5.5 0 0 1 4 8z"}))):wp.element.createElement("span",{className:"digiblocks-faq-icon-circle-plus"},wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 16 16",width:"1em",height:"1em"},wp.element.createElement("path",{d:"M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"}),wp.element.createElement("path",{d:"M8 4a.5.5 0 0 1 .5.5v3h3a.5.5 0 0 1 0 1h-3v3a.5.5 0 0 1-1 0v-3h-3a.5.5 0 0 1 0-1h3v-3A.5.5 0 0 1 8 4z"})));default:return e?wp.element.createElement("span",{className:"digiblocks-faq-icon-minus"},"\u2014"):wp.element.createElement("span",{className:"digiblocks-faq-icon-plus"},"+")}},Fe=e=>{switch(e){case"%":return 100;case"em":case"rem":return 50;case"vw":case"vh":return 100;default:return 2e3}},Ae=e=>{switch(e){case"%":case"vw":case"vh":return 1;case"em":case"rem":return .1;default:return 1}},Qe=(e,o)=>{let n={left:"0%",center:"50%",right:"100%"},r={top:"0%",center:"50%",bottom:"100%"},f=n[e.xAnchor?.[o]||"center"],k=r[e.yAnchor?.[o]||"center"];return`${f} ${k}`},Le=(e,o)=>{if(!e)return"";let n=[],r=c=>{if(!c)return"";let d=c[o],X=h=>h===""||h===void 0||h===null?!0:typeof h=="object"&&h!==null?h.value===""||h.value===void 0||h.value===null:!1;return o==="tablet"&&X(d)&&(d=c.desktop),o==="mobile"&&X(d)&&(d=c.tablet,X(d)&&(d=c.desktop)),typeof d=="object"&&d!==null?d.value!==void 0?d.value:"":d},f=r(e.rotate);if(f!==""&&f!==void 0&&f!==null){if(e.rotate3d){let c=r(e.perspective);c!==""&&c!==void 0&&c!==null&&n.push(`perspective(${c}px)`)}n.push(`rotate(${f}deg)`)}if(e.rotate3d){let c=r(e.rotateX);c!==""&&c!==void 0&&c!==null&&n.push(`rotateX(${c}deg)`);let d=r(e.rotateY);d!==""&&d!==void 0&&d!==null&&n.push(`rotateY(${d}deg)`)}let k=e.offsetX?.[o]?.value,w=e.offsetY?.[o]?.value,J=k!==""&&k!==void 0&&k!==null,M=w!==""&&w!==void 0&&w!==null;if(J||M){let c=J?`${k}${e.offsetX[o].unit||"px"}`:"0",d=M?`${w}${e.offsetY[o].unit||"px"}`:"0";n.push(`translate(${c}, ${d})`)}if(e.keepProportions){let c=r(e.scale);c!==""&&c!==void 0&&c!==null&&c!=1&&n.push(`scale(${c})`)}else{let c=r(e.scaleX),d=r(e.scaleY),X=c!==""&&c!==void 0&&c!==null?c:1,h=d!==""&&d!==void 0&&d!==null?d:1;(X!=1||h!=1)&&n.push(`scale(${X}, ${h})`)}let A=r(e.skewX);A!==""&&A!==void 0&&A!==null&&n.push(`skewX(${A}deg)`);let K=r(e.skewY);return K!==""&&K!==void 0&&K!==null&&n.push(`skewY(${K}deg)`),e.flipHorizontal&&n.push("scaleX(-1)"),e.flipVertical&&n.push("scaleY(-1)"),n.length>0?n.join(" "):""},wt=()=>{let e=window.digi.responsiveState.activeDevice,o=Z[e]!==void 0?Z[e]:16,n="";_&&_!=="default"&&_!=="none"?n=`
				border-style: ${_};
				border-color: ${N||"#e0e0e0"};
				${q(W,"border-width",e)}
				${q(u,"border-radius",e)}
			`:n="border: none;";let r="box-shadow: none;";I&&I.enable&&(r=`box-shadow: ${I.position==="inset"?"inset ":""}${I.horizontal}px ${I.vertical}px ${I.blur}px ${I.spread}px ${I.color};`);let f=`${q(R,"padding",e)}`,k="";if(m){m.fontFamily&&(k+=`font-family: ${m.fontFamily};`);let a=p(m.fontSize,e);a&&a.value!==""&&a.value!==null&&a.value!==void 0&&(k+=`font-size: ${a.value}${a.unit!==null?a.unit:""};`),m.fontWeight&&(k+=`font-weight: ${m.fontWeight};`),m.fontStyle&&(k+=`font-style: ${m.fontStyle};`),m.textTransform&&(k+=`text-transform: ${m.textTransform};`),m.textDecoration&&(k+=`text-decoration: ${m.textDecoration};`);let s=p(m.lineHeight,e);s&&s.value!==""&&s.value!==null&&s.value!==void 0&&(k+=`line-height: ${s.value}${s.unit!==null?s.unit:""};`);let b=p(m.letterSpacing,e);b&&b.value!==""&&b.value!==null&&b.value!==void 0&&(k+=`letter-spacing: ${b.value}${b.unit!==null?b.unit:""};`)}let w="";if(v){v.fontFamily&&(w+=`font-family: ${v.fontFamily};`);let a=p(v.fontSize,e);a&&a.value!==""&&a.value!==null&&a.value!==void 0&&(w+=`font-size: ${a.value}${a.unit!==null?a.unit:""};`),v.fontWeight&&(w+=`font-weight: ${v.fontWeight};`),v.fontStyle&&(w+=`font-style: ${v.fontStyle};`),v.textTransform&&(w+=`text-transform: ${v.textTransform};`),v.textDecoration&&(w+=`text-decoration: ${v.textDecoration};`);let s=p(v.lineHeight,e);s&&s.value!==""&&s.value!==null&&s.value!==void 0&&(w+=`line-height: ${s.value}${s.unit!==null?s.unit:""};`);let b=p(v.letterSpacing,e);b&&b.value!==""&&b.value!==null&&b.value!==void 0&&(w+=`letter-spacing: ${b.value}${b.unit!==null?b.unit:""};`)}let J="";F&&F.enable&&(J=`box-shadow: ${F.position==="inset"?"inset ":""}${F.horizontal}px ${F.vertical}px ${F.blur}px ${F.spread}px ${F.color};`);let M="";if(ne&&ne!=="default"){M+=`position: ${ne} !important;`;let a=z?.[e]?.value,s=z?.[e]?.unit||"px";(a===""||a===void 0)&&(e==="tablet"?a=z?.desktop?.value:e==="mobile"&&(a=z?.tablet?.value!==""&&z?.tablet?.value!==void 0?z?.tablet?.value:z?.desktop?.value)),a!==""&&a!==void 0&&(Me==="left"?M+=`left: ${a}${s};`:M+=`right: ${a}${s};`);let b=H?.[e]?.value,Re=H?.[e]?.unit||"px";(b===""||b===void 0)&&(e==="tablet"?b=H?.desktop?.value:e==="mobile"&&(b=H?.tablet?.value!==""&&H?.tablet?.value!==void 0?H?.tablet?.value:H?.desktop?.value)),b!==""&&b!==void 0&&(Pe==="top"?M+=`top: ${b}${Re};`:M+=`bottom: ${b}${Re};`)}se!==""&&se!==void 0&&se!==null&&(M+=`z-index: ${se};`);let A="",K=Le(we,e);K&&(A+=`transform: ${K};`,A+=`transform-origin: ${Qe(we,e)};`);let c=Le(V,e);if(c&&V&&V.transitionDuration!==""&&V.transitionDuration!==void 0&&V.transitionDuration!==null){let a=V.transitionDuration;A+=`transition: transform ${a}ms ease;`}let d="";c&&(d+=`transform: ${c};`,d+=`transform-origin: ${Qe(V,e)};`);let X=`
			/* FAQ Block - ${i} */
			.${i} {
				${q(de,"margin",e)}
				width: 100%;
                ${M}
				${A}
			}

            .${i}:hover {
                ${J}
				${d}
            }
			
			/* Base styles for questions and answers */
			.${i} .digiblocks-faq-question {
				cursor: pointer;
				-webkit-user-select: none;
				-moz-user-select: none;
				-ms-user-select: none;
				user-select: none;
				display: flex;
				align-items: center;
				${Te==="left"?"flex-direction: row-reverse; justify-content: flex-end;":"justify-content: space-between;"}
			}
			
			.${i} .digiblocks-faq-question-text {
				color: ${ie};
				${k}
				margin: 0;
				flex: 1;
				${le?"display: flex; align-items: center; gap: .5rem;":""}
				transition: color 0.3s ease;
			}
			
			.${i} .digiblocks-faq-question-prefix {
				${xe?`color: ${xe};`:""}
				font-weight: bold;
			}
			
			.${i} .digiblocks-faq-answer-prefix {
				${$e?`color: ${$e};`:""}
				font-weight: bold;
			}
			
			.${i} .digiblocks-faq-answer-content {
				display: flex;
				${ae?"display: flex; gap: .5rem;":""}
				color: ${ce};
				${w}
			}
			
			/* Handle answer display states */
			.${i} .digiblocks-faq-answer {
				overflow: hidden;
				display: none;
				transition: height 0.3s ease;
			}
			
			.${i} .digiblocks-faq-item.is-active .digiblocks-faq-answer {
				display: block;
			}
			
			/* Icon styles */
			.${i} .digiblocks-faq-question {
				gap: 15px;
			}

			.${i} .digiblocks-faq-question-icon {
				display: flex;
				align-items: center;
				justify-content: center;
				color: ${Be};
				transition: all 0.3s ease;
				font-size: ${p(G,e)}px;
			}
			
			.${i} .digiblocks-faq-question-icon span {
				display: flex;
				align-items: center;
				justify-content: center;
			}
			
			.${i} .digiblocks-faq-question-icon svg {
				width: ${p(G,e)}px;
				height: ${p(G,e)}px;
				transition: transform 0.3s ease;
				fill: currentColor;
			}
			
			/* Rotate icons when active */
			.${i} .digiblocks-faq-item.is-active .digiblocks-faq-question-icon .digiblocks-faq-icon-arrow,
			.${i} .digiblocks-faq-item.is-active .digiblocks-faq-question-icon .digiblocks-faq-icon-chevron,
			.${i} .digiblocks-faq-item.is-active .digiblocks-faq-question-icon .digiblocks-faq-icon-triangle {
				transform: rotate(180deg);
			}
			
			.${i} .digiblocks-faq-icon-arrow,
			.${i} .digiblocks-faq-icon-chevron,
			.${i} .digiblocks-faq-icon-triangle {
				display: inline-flex;
				transition: transform 0.3s ease;
			}
			
			/* Handle hover state */
			.${i} .digiblocks-faq-question:hover .digiblocks-faq-question-text {
				${x?`color: ${x};`:""}
			}
			
			.${i} .digiblocks-faq-question:hover .digiblocks-faq-question-icon {
				${me?`color: ${me};`:""}
			}
			
			/* Handle active state */
			.${i} .digiblocks-faq-item.is-active .digiblocks-faq-question-text {
				color: ${y};
			}
			
			.${i} .digiblocks-faq-item.is-active .digiblocks-faq-question-icon {
				color: ${ze};
			}

			/* Visibility Controls */
			${S.desktop?`
				@media (min-width: 992px) {
					.${i} {
						opacity: 0.5 !important;
					}
				}
			`:""}

			${S.tablet?`
				@media (min-width: 768px) and (max-width: 991px) {
					.${i} {
						opacity: 0.5 !important;
					}
				}
			`:""}

			${S.mobile?`
				@media (max-width: 767px) {
					.${i} {
						opacity: 0.5 !important;
					}
				}
			`:""}
		`,h="";switch(U){case"boxed":h=`
					.${i} .digiblocks-faq-item {
						${n}
						${r}
						background-color: ${E||"#ffffff"};
						transition: all 0.3s ease;
						margin-bottom: ${o}px;
					}
					
					.${i} .digiblocks-faq-item:hover {
						${J}
						${P?`background-color: ${P};`:""}
						${T?`border-color: ${T};`:""}
					}
					
					.${i} .digiblocks-faq-question {
						${f}
					}
					
					.${i} .digiblocks-faq-answer {
						${f}
						border-top: 1px solid ${N||"#e0e0e0"};
						${D?`background-color: ${D};`:""}
					}
					
					.${i} .digiblocks-faq-item.is-active {
						${O?`background-color: ${O};`:""}
					}
				`;break;case"classic":h=`
					.${i} .digiblocks-faq-item {
						border: none;
						border-bottom: 1px solid ${N||"#e0e0e0"};
						background-color: transparent;
						margin-bottom: ${o}px;
						transition: all 0.3s ease;
					}
					
					.${i} .digiblocks-faq-question {
						${f}
					}
					
					.${i} .digiblocks-faq-answer {
						${q(R,"padding",e)}
						padding-top: 0;
					}
				`;break;case"separated":h=`
					.${i} .digiblocks-faq-item {
						margin-bottom: ${o}px;
						transition: all 0.3s ease;
					}
					
					.${i} .digiblocks-faq-question {
						${f}
						${n}
						${r}
						background-color: ${E||"#ffffff"};
					}
					
					.${i} .digiblocks-faq-question:hover {
						${x?`color: ${x};`:""}
						${P?`background-color: ${P};`:""}
						${T?`border-color: ${T};`:""}
						${J}
					}
					
					.${i} .digiblocks-faq-item.is-active .digiblocks-faq-question {
						${y?`color: ${y};`:""}
						${O?`background-color: ${O};`:""}
					}
					
					.${i} .digiblocks-faq-answer {
						${f}
						${D?`background-color: ${D};`:""}
						${n}
						border-top: none;
						border-top-left-radius: 0;
						border-top-right-radius: 0;
						border-bottom-left-radius: ${u&&u[e]?u[e].left+u[e].unit:"8px"};
						border-bottom-right-radius: ${u&&u[e]?u[e].right+u[e].unit:"8px"};
						margin-top: -1px;
					}
				`;break;case"minimalist":h=`
					.${i} .digiblocks-faq-item {
						margin-bottom: ${o}px;
						transition: all 0.3s ease;
						background-color: transparent;
					}
					
					.${i} .digiblocks-faq-question {
						${f}
						border-bottom: 2px solid ${N||"#e0e0e0"};
					}
					
					.${i} .digiblocks-faq-question:hover {
						${x?`color: ${x};`:""}
						border-color: ${x||T||"#cccccc"};
					}
					
					.${i} .digiblocks-faq-item.is-active .digiblocks-faq-question {
						${y?`color: ${y};`:""}
						border-color: ${y||"#1e73be"};
					}
					
					.${i} .digiblocks-faq-answer {
						${q(R,"padding",e)}
					}
				`;break;case"bordered":h=`
					.${i} .digiblocks-faq-item {
						${n}
						background-color: transparent;
						margin-bottom: ${o}px;
						transition: all 0.3s ease;
						overflow: hidden;
					}
					
					.${i} .digiblocks-faq-item:hover {
						${T?`border-color: ${T};`:""}
					}
					
					.${i} .digiblocks-faq-question {
						${f}
						background-color: ${E||"#f8f9fa"};
					}
					
					.${i} .digiblocks-faq-question:hover {
						${x?`color: ${x};`:""}
						${P?`background-color: ${P};`:""}
					}
					
					.${i} .digiblocks-faq-item.is-active .digiblocks-faq-question {
						${y?`color: ${y};`:""}
						${O?`background-color: ${O};`:""}
					}
					
					.${i} .digiblocks-faq-answer {
						${f}
						${D?`background-color: ${D};`:""}
					}
					
					.${i} .digiblocks-faq-item.is-active {
						border-color: ${y||N||"#1e73be"};
					}
				`;break;default:h=`
					.${i} .digiblocks-faq-item {
						${n}
						${r}
						background-color: ${E||"#ffffff"};
						transition: all 0.3s ease;
						margin-bottom: ${o}px;
					}
					
					.${i} .digiblocks-faq-question {
						${f}
					}
					
					.${i} .digiblocks-faq-answer {
						${f}
						border-top: 1px solid #e0e0e0;
					}
				`}let Tt=`
			.${i} .digiblocks-faq-item {
				position: relative;
			}
			
			.${i} .digiblocks-faq-item-controls {
				display: flex;
				gap: 5px;
				position: absolute;
				right: 10px;
				top: -28px;
				background-color: #fff;
				padding: 2px;
				border-radius: 3px;
				box-shadow: 0 1px 3px rgba(0,0,0,0.12);
				z-index: 10;
			}
		
			/* Respect the is-active class for showing/hiding answers */
			.${i} .digiblocks-faq-answer {
				display: none;
				transition: height 0.3s ease;
			}
			
			.${i} .digiblocks-faq-item.is-active .digiblocks-faq-answer {
				display: block;
			}
			
			.${i} .digiblocks-faq-schema {
				margin-top: 15px;
			}
		`,Bt=`
			@media (max-width: 991px) {
				.${i} {
					${q(de,"margin","tablet")}
				}
				
				.${i} .digiblocks-faq-item {
					margin-bottom: ${p(Z,"tablet")||o}px;
				}
				
				.${i} .digiblocks-faq-question,
				.${i} .digiblocks-faq-answer {
					${q(R,"padding","tablet")}
				}
				
				${U==="minimalist"?`
				.${i} .digiblocks-faq-answer {
					${q(R,"padding","tablet")}
					padding-left: 0;
					padding-right: 0;
				}
				`:""}
				
				${(()=>{let a=p(G,"tablet");return a?`
					.${i} .digiblocks-faq-question-icon {
						font-size: ${a}px;
					}
					
					.${i} .digiblocks-faq-question-icon svg {
						width: ${a}px;
						height: ${a}px;
					}
					`:""})()}
				
				${(()=>{let a=p(m?.fontSize,"tablet"),s=p(m?.lineHeight,"tablet");return!a&&!s?"":`
					.${i} .digiblocks-faq-question-text {
						${a?`font-size: ${a.value}${a.unit!==null?a.unit:""};`:""}
						${s?`line-height: ${s.value}${s.unit!==null?s.unit:""};`:""}
					}
					`})()}
				
				${(()=>{let a=p(v?.fontSize,"tablet"),s=p(v?.lineHeight,"tablet");return!a&&!s?"":`
					.${i} .digiblocks-faq-answer-content {
						${a?`font-size: ${a.value}${a.unit!==null?a.unit:""};`:""}
						${s?`line-height: ${s.value}${s.unit!==null?s.unit:""};`:""}
					}
					`})()}
			}
		`,zt=`
			@media (max-width: 767px) {
				.${i} {
					${q(de,"margin","mobile")}
				}
				
				.${i} .digiblocks-faq-item {
					margin-bottom: ${p(Z,"mobile")||p(Z,"tablet")||o}px;
				}
				
				.${i} .digiblocks-faq-question,
				.${i} .digiblocks-faq-answer {
					${q(R,"padding","mobile")}
				}
				
				${U==="minimalist"?`
				.${i} .digiblocks-faq-answer {
					${q(R,"padding","mobile")}
					padding-left: 0;
					padding-right: 0;
				}
				`:""}
				
				${(()=>{let a=p(G,"mobile");return a?`
					.${i} .digiblocks-faq-question-icon {
						font-size: ${a}px;
					}
					
					.${i} .digiblocks-faq-question-icon svg {
						width: ${a}px;
						height: ${a}px;
					}
					`:""})()}
				
				${(()=>{let a=p(m?.fontSize,"mobile"),s=p(m?.lineHeight,"mobile");return!a&&!s?"":`
					.${i} .digiblocks-faq-question-text {
						${a?`font-size: ${a.value}${a.unit!==null?a.unit:""};`:""}
						${s?`line-height: ${s.value}${s.unit!==null?s.unit:""};`:""}
					}
					`})()}
				
				${(()=>{let a=p(v?.fontSize,"mobile"),s=p(v?.lineHeight,"mobile");return!a&&!s?"":`
					.${i} .digiblocks-faq-answer-content {
						${a?`font-size: ${a.value}${a.unit!==null?a.unit:""};`:""}
						${s?`line-height: ${s.value}${s.unit!==null?s.unit:""};`:""}
					}
					`})()}
			}
		`;return`
			${X}
			${h}
			${Tt}
			${Bt}
			${zt}
		`},yt=e=>e==="normal"?wp.element.createElement(wp.element.Fragment,null,wp.element.createElement(j,{title:t("Question Colors","digiblocks"),initialOpen:!0,enableAlpha:!0,colorSettings:[{value:ie,onChange:o=>l({titleColor:o}),label:t("Text Color","digiblocks")},{value:E,onChange:o=>l({backgroundColor:o}),label:t("Background Color","digiblocks")},{value:xe,onChange:o=>l({questionPrefixColor:o}),label:t("Prefix Color","digiblocks"),disableCustomColors:!le}]})):e==="hover"?wp.element.createElement(wp.element.Fragment,null,wp.element.createElement(j,{title:t("Question Hover Colors","digiblocks"),initialOpen:!0,enableAlpha:!0,colorSettings:[{value:x,onChange:o=>l({titleHoverColor:o}),label:t("Text Color","digiblocks")},{value:P,onChange:o=>l({backgroundHoverColor:o}),label:t("Background Color","digiblocks")}]})):e==="active"?wp.element.createElement(wp.element.Fragment,null,wp.element.createElement(j,{title:t("Question Active Colors","digiblocks"),initialOpen:!0,enableAlpha:!0,colorSettings:[{value:y,onChange:o=>l({titleActiveColor:o}),label:t("Text Color","digiblocks")},{value:O,onChange:o=>l({backgroundActiveColor:o}),label:t("Background Color","digiblocks")}]})):null,qt=e=>e==="normal"?wp.element.createElement(wp.element.Fragment,null,wp.element.createElement(j,{title:t("Icon Colors","digiblocks"),initialOpen:!0,enableAlpha:!0,colorSettings:[{value:Be,onChange:o=>l({iconColor:o}),label:t("Icon Color","digiblocks")}]})):e==="hover"?wp.element.createElement(wp.element.Fragment,null,wp.element.createElement(j,{title:t("Icon Hover Colors","digiblocks"),initialOpen:!0,enableAlpha:!0,colorSettings:[{value:me,onChange:o=>l({iconHoverColor:o}),label:t("Icon Color","digiblocks")}]})):e==="active"?wp.element.createElement(wp.element.Fragment,null,wp.element.createElement(j,{title:t("Icon Active Colors","digiblocks"),initialOpen:!0,enableAlpha:!0,colorSettings:[{value:ze,onChange:o=>l({iconActiveColor:o}),label:t("Icon Color","digiblocks")}]})):null,Ct=()=>wp.element.createElement(wp.element.Fragment,null,wp.element.createElement(j,{title:t("Answer Colors","digiblocks"),initialOpen:!0,enableAlpha:!0,colorSettings:[{value:ce,onChange:e=>l({contentColor:e}),label:t("Text Color","digiblocks")},{value:D,onChange:e=>l({contentBackgroundColor:e}),label:t("Background Color","digiblocks")},{value:$e,onChange:e=>l({answerPrefixColor:e}),label:t("Prefix Color","digiblocks"),disableCustomColors:!ae}]})),St=()=>{switch(Oe){case"options":return wp.element.createElement(wp.element.Fragment,null,wp.element.createElement($,{tab:"options",name:"content-settings",title:t("Items","digiblocks"),initialOpen:!0},wp.element.createElement(ge,{label:t("Allow Multiple Open","digiblocks"),checked:ke,onChange:()=>l({allowMultipleOpen:!ke}),help:t("When enabled, multiple FAQ items can be open at the same time.","digiblocks"),__nextHasNoMarginBottom:!0}),wp.element.createElement(Q,{label:t("Layout","digiblocks"),value:U,options:dt,onChange:e=>l({layout:e}),__next40pxDefaultSize:!0,__nextHasNoMarginBottom:!0}),wp.element.createElement("div",{className:"components-base-control"},wp.element.createElement("div",{className:"components-base-control__field"},wp.element.createElement("label",{htmlFor:"question-prefix",className:"components-base-control__label"},t("Question Prefix","digiblocks")),wp.element.createElement(ue,{id:"question-prefix",value:le||"",onChange:e=>l({questionPrefix:e}),placeholder:t("Example: Q:","digiblocks"),__next40pxDefaultSize:!0,__nextHasNoMarginBottom:!0}),wp.element.createElement("p",{className:"components-base-control__help"},t("Add a prefix to questions (e.g., 'Q:').","digiblocks")))),wp.element.createElement("div",{className:"components-base-control"},wp.element.createElement("div",{className:"components-base-control__field"},wp.element.createElement("label",{htmlFor:"answer-prefix",className:"components-base-control__label"},t("Answer Prefix","digiblocks")),wp.element.createElement(ue,{id:"answer-prefix",value:ae||"",onChange:e=>l({answerPrefix:e}),placeholder:t("Example: A:","digiblocks"),__next40pxDefaultSize:!0,__nextHasNoMarginBottom:!0}),wp.element.createElement("p",{className:"components-base-control__help"},t("Add a prefix to answers (e.g., 'A:').","digiblocks")))),wp.element.createElement(Ee,{label:t("Items Spacing","digiblocks")},wp.element.createElement(ye,{value:Z[Y],onChange:e=>l({itemsSpacing:{...Z,[Y]:e}}),min:0,max:100,step:1,__next40pxDefaultSize:!0,__nextHasNoMarginBottom:!0}))),wp.element.createElement($,{tab:"options",name:"icon-settings",title:t("Icon Settings","digiblocks"),initialOpen:!1},wp.element.createElement(Q,{label:t("Icon Type","digiblocks"),value:He,options:st,onChange:e=>l({iconType:e}),__next40pxDefaultSize:!0,__nextHasNoMarginBottom:!0}),wp.element.createElement(Q,{label:t("Icon Position","digiblocks"),value:Te,options:rt,onChange:e=>l({iconPosition:e}),__next40pxDefaultSize:!0,__nextHasNoMarginBottom:!0}),wp.element.createElement(Ee,{label:t("Icon Size","digiblocks")},wp.element.createElement(ye,{value:G[Y],onChange:e=>l({iconSize:{...G,[Y]:e}}),min:8,max:100,step:1,__next40pxDefaultSize:!0,__nextHasNoMarginBottom:!0}))),wp.element.createElement($,{tab:"options",name:"schema-settings",title:t("SEO Schema","digiblocks"),initialOpen:!1},wp.element.createElement(Q,{label:t("Schema Type","digiblocks"),value:et,options:ut,onChange:e=>l({schemaType:e}),__next40pxDefaultSize:!0,__nextHasNoMarginBottom:!0}),wp.element.createElement(ue,{label:t("Schema Name","digiblocks"),value:tt,onChange:e=>l({schemaName:e}),placeholder:t("Example: Product FAQ","digiblocks"),help:t("Name for your FAQ schema (e.g., Company FAQ, Product FAQ).","digiblocks"),__next40pxDefaultSize:!0,__nextHasNoMarginBottom:!0})),wp.element.createElement($,{tab:"options",name:"heading-settings",title:t("HTML Settings","digiblocks"),initialOpen:!1},wp.element.createElement(Q,{label:t("Question Tag","digiblocks"),value:Ke,options:ct,onChange:e=>l({titleTag:e}),help:t("HTML tag for questions. Default is h3.","digiblocks"),__next40pxDefaultSize:!0,__nextHasNoMarginBottom:!0})));case"style":return wp.element.createElement(wp.element.Fragment,null,wp.element.createElement($,{tab:"style",name:"question-styles",title:t("Question Styles","digiblocks"),initialOpen:!0},wp.element.createElement(Ye,{className:"digiblocks-control-tabs",activeClass:"active-tab",tabs:Ie},e=>yt(e.name)),wp.element.createElement(Ge,{label:t("Question Typography","digiblocks"),value:m,onChange:e=>l({titleTypography:e})})),wp.element.createElement($,{tab:"style",name:"answer-styles",title:t("Answer Styles","digiblocks"),initialOpen:!1},Ct(),wp.element.createElement(Ge,{label:t("Answer Typography","digiblocks"),value:v,onChange:e=>l({contentTypography:e})})),wp.element.createElement($,{tab:"style",name:"icon-styles",title:t("Icon Styles","digiblocks"),initialOpen:!1},wp.element.createElement(Ye,{className:"digiblocks-control-tabs",activeClass:"active-tab",tabs:Ie},e=>qt(e.name))),wp.element.createElement($,{tab:"style",name:"border-box",title:t("Border & Radius","digiblocks"),initialOpen:!1},U!=="classic"&&U!=="minimalist"&&wp.element.createElement(wp.element.Fragment,null,wp.element.createElement(Q,{label:t("Border Style","digiblocks"),value:_||"default",options:at,onChange:e=>{e!=="default"&&e!=="none"&&(_==="default"||_==="none"||!_)&&((!W||Object.keys(W).length===0)&&l({borderWidth:{desktop:{top:1,right:1,bottom:1,left:1,unit:"px"},tablet:{top:"",right:"",bottom:"",left:"",unit:"px"},mobile:{top:"",right:"",bottom:"",left:"",unit:"px"}}}),(!u||Object.keys(u).length===0)&&l({borderRadius:{desktop:{top:8,right:8,bottom:8,left:8,unit:"px"},tablet:{top:"",right:"",bottom:"",left:"",unit:"px"},mobile:{top:"",right:"",bottom:"",left:"",unit:"px"}}})),l({borderStyle:e})},__next40pxDefaultSize:!0,__nextHasNoMarginBottom:!0}),_&&_!=="default"&&_!=="none"&&wp.element.createElement(wp.element.Fragment,null,wp.element.createElement(j,{title:t("Border Colors","digiblocks"),enableAlpha:!0,colorSettings:[{value:N,onChange:e=>l({borderColor:e}),label:t("Border Color","digiblocks")},{value:T,onChange:e=>l({borderHoverColor:e}),label:t("Border Hover Color","digiblocks")}]}),wp.element.createElement(fe,{label:t("Border Width","digiblocks"),value:W,onChange:e=>l({borderWidth:e})}),wp.element.createElement(fe,{label:t("Border Radius","digiblocks"),value:u,onChange:e=>l({borderRadius:e}),units:[{label:"px",value:"px"},{label:"%",value:"%"}]})))),wp.element.createElement($,{tab:"style",name:"shadow",title:t("Box Shadow","digiblocks"),initialOpen:!1},wp.element.createElement(It,{normalValue:I,hoverValue:F,onNormalChange:e=>l({boxShadow:e}),onHoverChange:e=>l({boxShadowHover:e})})));case"advanced":return wp.element.createElement(wp.element.Fragment,null,wp.element.createElement($,{tab:"advanced",name:"spacing",title:t("Spacing","digiblocks"),initialOpen:!0},wp.element.createElement(fe,{label:t("Padding","digiblocks"),value:R,onChange:e=>l({padding:e})}),wp.element.createElement(fe,{label:t("Margin","digiblocks"),value:de,onChange:e=>l({margin:e})})),wp.element.createElement($,{tab:"advanced",name:"position",title:t("Position","digiblocks"),initialOpen:!1},wp.element.createElement(Q,{label:t("Position","digiblocks"),value:ne,options:[{label:t("Default","digiblocks"),value:"default"},{label:t("Relative","digiblocks"),value:"relative"},{label:t("Absolute","digiblocks"),value:"absolute"},{label:t("Fixed","digiblocks"),value:"fixed"}],onChange:e=>l({position:e}),__nextHasNoMarginBottom:!0}),ne!=="default"&&wp.element.createElement(wp.element.Fragment,null,wp.element.createElement(Xe,{label:t("Horizontal Orientation","digiblocks"),value:Me,isBlock:!0,onChange:e=>l({horizontalOrientation:e}),__nextHasNoMarginBottom:!0},wp.element.createElement(pe,{value:"left",label:t("Left","digiblocks")}),wp.element.createElement(pe,{value:"right",label:t("Right","digiblocks")})),wp.element.createElement(We,{label:t("Offset","digiblocks"),value:z,onChange:e=>l({horizontalOffset:e}),units:[{label:"px",value:"px"},{label:"%",value:"%"},{label:"em",value:"em"},{label:"rem",value:"rem"},{label:"vw",value:"vw"},{label:"vh",value:"vh"}],defaultUnit:"px",min:0,max:Fe(z?.[Y]?.unit||"px"),step:Ae(z?.[Y]?.unit||"px")}),wp.element.createElement(Xe,{label:t("Vertical Orientation","digiblocks"),value:Pe,isBlock:!0,onChange:e=>l({verticalOrientation:e}),__nextHasNoMarginBottom:!0},wp.element.createElement(pe,{value:"top",label:t("Top","digiblocks")}),wp.element.createElement(pe,{value:"bottom",label:t("Bottom","digiblocks")})),wp.element.createElement(We,{label:t("Offset","digiblocks"),value:H,onChange:e=>l({verticalOffset:e}),units:[{label:"px",value:"px"},{label:"%",value:"%"},{label:"em",value:"em"},{label:"rem",value:"rem"},{label:"vw",value:"vw"},{label:"vh",value:"vh"}],defaultUnit:"px",min:0,max:Fe(H?.[Y]?.unit||"px"),step:Ae(H?.[Y]?.unit||"px")})),wp.element.createElement(ye,{label:t("Z-Index","digiblocks"),value:se,onChange:e=>l({zIndex:e}),min:-999,max:9999,allowReset:!0,__nextHasNoMarginBottom:!0})),wp.element.createElement($,{tab:"advanced",name:"transform",title:t("Transform","digiblocks"),initialOpen:!1},wp.element.createElement(At,{normalValue:we,hoverValue:V,onNormalChange:e=>l({transform:e}),onHoverChange:e=>l({transformHover:e})})),wp.element.createElement($,{tab:"advanced",name:"animation",title:t("Animation","digiblocks"),initialOpen:!1},wp.element.createElement(Q,{label:t("Animation Effect","digiblocks"),value:B,options:nt,onChange:e=>l({animation:e}),__next40pxDefaultSize:!0,__nextHasNoMarginBottom:!0}),B&&B!=="none"&&wp.element.createElement(wp.element.Fragment,null,wp.element.createElement(Q,{label:t("Animation Duration","digiblocks"),value:ve,options:[{label:t("Slow","digiblocks"),value:"slow"},{label:t("Normal","digiblocks"),value:"normal"},{label:t("Fast","digiblocks"),value:"fast"}],onChange:e=>l({animationDuration:e}),__next40pxDefaultSize:!0,__nextHasNoMarginBottom:!0}),wp.element.createElement(ue,{label:t("Animation Delay (ms)","digiblocks"),value:he||0,onChange:e=>l({animationDelay:parseInt(e)||0}),type:"number",min:0,step:100,__next40pxDefaultSize:!0,__nextHasNoMarginBottom:!0})),B&&B!=="none"&&wp.element.createElement("div",{style:{marginTop:"10px"}},wp.element.createElement(te,{variant:"secondary",isSecondary:!0,onClick:lt,style:{width:"100%"}},t("Preview Animation","digiblocks")))),wp.element.createElement($,{tab:"advanced",name:"visibility",title:t("Visibility","digiblocks"),initialOpen:!1},wp.element.createElement("div",{className:"components-base-control__help",style:{padding:"12px",backgroundColor:"#f0f6fc",border:"1px solid #c3ddfd",borderRadius:"4px",marginBottom:"16px"}},wp.element.createElement("strong",null,t("Editor Note:","digiblocks")),wp.element.createElement("br",null),t("Hidden elements appear with reduced opacity in the editor for easy editing. Visibility changes only take effect on the frontend.","digiblocks")),wp.element.createElement(ge,{label:t("Hide on Desktop","digiblocks"),checked:S.desktop,onChange:e=>l({visibility:{...S,desktop:e}}),__nextHasNoMarginBottom:!0}),wp.element.createElement(ge,{label:t("Hide on Tablet","digiblocks"),checked:S.tablet,onChange:e=>l({visibility:{...S,tablet:e}}),__nextHasNoMarginBottom:!0}),wp.element.createElement(ge,{label:t("Hide on Mobile","digiblocks"),checked:S.mobile,onChange:e=>l({visibility:{...S,mobile:e}}),__nextHasNoMarginBottom:!0})),wp.element.createElement($,{tab:"advanced",name:"additional",title:t("Additional","digiblocks"),initialOpen:!1},wp.element.createElement("div",{className:"components-base-control html-anchor-control"},wp.element.createElement("div",{className:"components-base-control__field"},wp.element.createElement("label",{className:"components-base-control__label",htmlFor:"html-anchor"},t("HTML anchor","digiblocks")),wp.element.createElement("input",{className:"components-text-control__input",type:"text",id:"html-anchor",value:ee||"",onChange:e=>l({anchor:e.target.value}),"aria-describedby":"html-anchor-help",autoCapitalize:"none",autoComplete:"off"})),wp.element.createElement("p",{id:"html-anchor-help",className:"components-base-control__help"},t(`Enter a word or two \u2014 without spaces \u2014 to make a unique web address just for this block, called an "anchor". Then, you'll be able to link directly to this section of your page.`,"digiblocks")," ",wp.element.createElement("a",{className:"components-external-link",href:"https://wordpress.org/documentation/article/page-jumps/",target:"_blank",rel:"external noreferrer noopener"},wp.element.createElement("span",{className:"components-external-link__contents"},t("Learn more about anchors","digiblocks")),wp.element.createElement("span",{className:"components-external-link__icon","aria-label":"(opens in a new tab)"},"\u2197")))),wp.element.createElement("div",{className:"components-base-control"},wp.element.createElement("div",{className:"components-base-control__field"},wp.element.createElement("label",{className:"components-base-control__label",htmlFor:"additional-css-classes"},t("Additional CSS class(es)","digiblocks")),wp.element.createElement("input",{className:"components-text-control__input",type:"text",id:"additional-css-classes",value:re||"",onChange:e=>l({customClasses:e.target.value}),"aria-describedby":"additional-css-classes-help",autoComplete:"off"})),wp.element.createElement("p",{id:"additional-css-classes-help",className:"components-base-control__help"},t("Separate multiple classes with spaces.","digiblocks")))))}},_t=()=>!g||g.length===0?wp.element.createElement("div",{className:"digiblocks-no-items"},wp.element.createElement("p",null,t("No FAQ items found. Please add some items.","digiblocks"))):g.map((e,o)=>{let n=o===g.length-1;return wp.element.createElement("div",{key:e.id,className:`digiblocks-faq-item ${e.isOpen?"is-active":""}`,style:n?{marginBottom:0}:{}},wp.element.createElement("div",{className:"digiblocks-faq-question",onClick:()=>ht(o)},wp.element.createElement("div",{className:"digiblocks-faq-question-text"},le&&wp.element.createElement("span",{className:"digiblocks-faq-question-prefix"},le),wp.element.createElement(Ve,{tagName:"span",value:e.title,onChange:r=>kt(r,o),placeholder:t("Enter question...","digiblocks"),allowedFormats:["core/bold","core/italic"],className:"digiblocks-faq-question-text-content"})),wp.element.createElement("span",{className:"digiblocks-faq-question-icon"},$t(e.isOpen))),wp.element.createElement("div",{className:"digiblocks-faq-answer"},wp.element.createElement("div",{className:"digiblocks-faq-answer-content"},ae&&wp.element.createElement("span",{className:"digiblocks-faq-answer-prefix"},ae),wp.element.createElement(Ve,{tagName:"div",value:e.content,onChange:r=>xt(r,o),placeholder:t("Enter answer...","digiblocks"),allowedFormats:["core/bold","core/italic","core/link","core/image","core/list"],className:"digiblocks-faq-answer-text"}))),wp.element.createElement("div",{className:"digiblocks-faq-item-controls"},wp.element.createElement(be,{text:t("Move Up","digiblocks")},wp.element.createElement(te,{className:"digiblocks-faq-item-move-up",onClick:()=>mt(o),icon:wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 384 512"},wp.element.createElement("path",{d:"M169.4 137.4c12.5-12.5 32.8-12.5 45.3 0l160 160c12.5 12.5 12.5 32.8 0 45.3s-32.8 12.5-45.3 0L192 205.3 54.6 342.6c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3l160-160z"})),disabled:o===0,isSmall:!0})),wp.element.createElement(be,{text:t("Move Down","digiblocks")},wp.element.createElement(te,{className:"digiblocks-faq-item-move-down",onClick:()=>vt(o),icon:wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 384 512"},wp.element.createElement("path",{d:"M169.4 374.6c12.5 12.5 32.8 12.5 45.3 0l160-160c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192 306.7 54.6 169.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l160 160z"})),disabled:o===g.length-1,isSmall:!0})),wp.element.createElement(be,{text:t("Duplicate","digiblocks")},wp.element.createElement(te,{className:"digiblocks-faq-item-duplicate",onClick:()=>ft(o),icon:wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 448 512"},wp.element.createElement("path",{d:"M192 0c-35.3 0-64 28.7-64 64l0 256c0 35.3 28.7 64 64 64l192 0c35.3 0 64-28.7 64-64l0-200.6c0-17.4-7.1-34.1-19.7-46.2L370.6 17.8C358.7 6.4 342.8 0 326.3 0L192 0zM64 128c-35.3 0-64 28.7-64 64L0 448c0 35.3 28.7 64 64 64l192 0c35.3 0 64-28.7 64-64l0-16-64 0 0 16-192 0 0-256 16 0 0-64-16 0z"})),isSmall:!0})),wp.element.createElement(be,{text:t("Remove","digiblocks")},wp.element.createElement(te,{className:"digiblocks-faq-item-remove",onClick:()=>pt(o),icon:wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 448 512"},wp.element.createElement("path",{d:"M136.7 5.9L128 32 32 32C14.3 32 0 46.3 0 64S14.3 96 32 96l384 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-96 0-8.7-26.1C306.9-7.2 294.7-16 280.9-16L167.1-16c-13.8 0-26 8.8-30.4 21.9zM416 144L32 144 53.1 467.1C54.7 492.4 75.7 512 101 512L347 512c25.3 0 46.3-19.6 47.9-44.9L416 144z"})),isSmall:!0}))))}),Nt=Mt({className:`digiblocks-faq-block ${i} ${U||"boxed"} ${re||""}`,id:ee||null});return wp.element.createElement(wp.element.Fragment,null,wp.element.createElement(Pt,null,wp.element.createElement(Ft,{tabs:gt,activeTab:Oe,onSelect:ot},St())),wp.element.createElement("style",{dangerouslySetInnerHTML:{__html:wt()}}),wp.element.createElement("div",{...Nt},wp.element.createElement("div",{className:"digiblocks-faq-items"},_t()),wp.element.createElement(te,{variant:"primary",icon:"plus",onClick:bt,style:{width:"100%",marginTop:"20px",justifyContent:"center"}},t("Add FAQ Item","digiblocks"))))},Ue=Qt;var{useBlockProps:Lt,RichText:Ze}=window.wp.blockEditor,Rt=({attributes:oe})=>{let{id:l,anchor:L,customClasses:i,items:ee,titleTag:S,layout:re,questionPrefix:g,answerPrefix:ie,animation:x,animationDuration:y,animationDelay:E,allowMultipleOpen:P,iconType:O}=oe,ce=["digiblocks-faq-block",l,re||"boxed",i||"",x!=="none"?`animate-${x} digi-animate-hidden`:""].filter(Boolean).join(" "),D=(u,W=O)=>{switch(W){case"plusMinus":return u?wp.element.createElement("span",{className:"digiblocks-faq-icon-minus"},wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 16 16",width:"1em",height:"1em"},wp.element.createElement("path",{fillRule:"evenodd",d:"M2 8a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11A.5.5 0 0 1 2 8Z"}))):wp.element.createElement("span",{className:"digiblocks-faq-icon-plus"},wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 16 16",width:"1em",height:"1em"},wp.element.createElement("path",{fillRule:"evenodd",d:"M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2Z"})));case"arrow":return wp.element.createElement("span",{className:`digiblocks-faq-icon-arrow ${u?"is-open":""}`},wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 16 16",width:"1em",height:"1em"},wp.element.createElement("path",{fillRule:"evenodd",d:"M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708z"})));case"chevron":return wp.element.createElement("span",{className:`digiblocks-faq-icon-chevron ${u?"is-open":""}`},wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 16 16",width:"1em",height:"1em"},wp.element.createElement("path",{fillRule:"evenodd",d:"M1.553 6.776a.5.5 0 0 1 .67-.223L8 9.44l5.776-2.888a.5.5 0 1 1 .448.894l-6 3a.5.5 0 0 1-.448 0l-6-3a.5.5 0 0 1-.223-.67z"})));case"triangle":return wp.element.createElement("span",{className:`digiblocks-faq-icon-triangle ${u?"is-open":""}`},wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 16 16",width:"1em",height:"1em"},wp.element.createElement("path",{d:"m12.14 8.753-5.482 4.796c-.646.566-1.658.106-1.658-.753V3.204a1 1 0 0 1 1.659-.753l5.48 4.796a1 1 0 0 1 0 1.506z"})));case"circlePlusMinus":return u?wp.element.createElement("span",{className:"digiblocks-faq-icon-circle-minus"},wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 16 16",width:"1em",height:"1em"},wp.element.createElement("path",{d:"M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"}),wp.element.createElement("path",{d:"M4 8a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7A.5.5 0 0 1 4 8z"}))):wp.element.createElement("span",{className:"digiblocks-faq-icon-circle-plus"},wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 16 16",width:"1em",height:"1em"},wp.element.createElement("path",{d:"M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"}),wp.element.createElement("path",{d:"M8 4a.5.5 0 0 1 .5.5v3h3a.5.5 0 0 1 0 1h-3v3a.5.5 0 0 1-1 0v-3h-3a.5.5 0 0 1 0-1h3v-3A.5.5 0 0 1 8 4z"})));default:return u?wp.element.createElement("span",{className:"digiblocks-faq-icon-minus"},"\u2014"):wp.element.createElement("span",{className:"digiblocks-faq-icon-plus"},"+")}},N=Lt.save({className:ce,id:L||null,"data-allow-multiple":P?"true":"false"});x&&x!=="none"&&(N["data-animation-duration"]=y||"normal",N["data-animation-delay"]=E||0);let T=()=>!ee||ee.length===0?null:ee.map((u,W)=>wp.element.createElement("div",{key:u.id,className:`digiblocks-faq-item ${u.isOpen?"is-active":""}`,"data-item-id":u.id},wp.element.createElement("div",{className:"digiblocks-faq-question"},wp.element.createElement("div",{className:"digiblocks-faq-question-text"},g&&wp.element.createElement("span",{className:"digiblocks-faq-question-prefix"},g),wp.element.createElement(Ze.Content,{tagName:S||"h3",value:u.title,className:"digiblocks-faq-question-text-content"})),wp.element.createElement("span",{className:"digiblocks-faq-question-icon"},D(u.isOpen))),wp.element.createElement("div",{className:"digiblocks-faq-answer"},wp.element.createElement("div",{className:"digiblocks-faq-answer-content"},ie&&wp.element.createElement("span",{className:"digiblocks-faq-answer-prefix"},ie),wp.element.createElement(Ze.Content,{tagName:"div",className:"digiblocks-faq-answer-text",value:u.content})))));return wp.element.createElement("div",{...N},wp.element.createElement("div",{className:"digiblocks-faq-items"},T()))},Je=Rt;var{__:C}=window.wp.i18n,{registerBlockType:Vt}=window.wp.blocks,Ne=[{id:"faq-item-1",title:"What is a frequently asked question?",content:"A frequently asked question (FAQ) is a question that is commonly asked by users or customers. FAQs are typically displayed in a list with their answers to help visitors find information quickly.",isOpen:!0},{id:"faq-item-2",title:"How do I add more questions and answers?",content:'Simply click the "Add FAQ Item" button below to add more questions and answers to your FAQ section. You can also reorder, edit, or remove existing items using the control buttons.',isOpen:!1}];Vt("digiblocks/faq",{apiVersion:3,title:digiBlocksData.blocks.faq.title,category:"digiblocks",icon:{src:()=>{let{viewbox:oe,path:l}=digiBlocksData.blocks.faq.icon;return wp.element.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:`0 0 ${oe}`,className:"digiblocks-editor-icons"},wp.element.createElement("path",{d:l}))}},description:digiBlocksData.blocks.faq.description,keywords:[C("faq","digiblocks"),C("questions","digiblocks"),C("answers","digiblocks"),C("schema","digiblocks")],supports:{html:!1,className:!1,customClassName:!1,anchor:!1},attributes:{id:{type:"string",default:""},anchor:{type:"string",default:""},visibility:{type:"object",default:{desktop:!1,tablet:!1,mobile:!1}},customClasses:{type:"string",default:""},items:{type:"array",default:Ne},titleColor:{type:"string",default:""},titleHoverColor:{type:"string",default:""},titleActiveColor:{type:"string",default:"#1e73be"},backgroundColor:{type:"string",default:"#ffffff"},backgroundHoverColor:{type:"string",default:""},backgroundActiveColor:{type:"string",default:"#f7f7f7"},contentColor:{type:"string",default:"#666666"},contentBackgroundColor:{type:"string",default:""},borderColor:{type:"string",default:"#e0e0e0"},borderHoverColor:{type:"string",default:""},borderRadius:{type:"object",default:{desktop:{top:8,right:8,bottom:8,left:8,unit:"px"},tablet:{top:"",right:"",bottom:"",left:"",unit:"px"},mobile:{top:"",right:"",bottom:"",left:"",unit:"px"}}},borderWidth:{type:"object",default:{desktop:{top:1,right:1,bottom:1,left:1,unit:"px"},tablet:{top:"",right:"",bottom:"",left:"",unit:"px"},mobile:{top:"",right:"",bottom:"",left:"",unit:"px"}}},borderStyle:{type:"string",default:"solid"},boxShadow:{type:"object",default:{enable:!1,color:"rgba(0, 0, 0, 0.2)",horizontal:0,vertical:0,blur:0,spread:0,position:"outset"}},boxShadowHover:{type:"object",default:{enable:!1,color:"rgba(0, 0, 0, 0.2)",horizontal:0,vertical:0,blur:0,spread:0,position:"outset"}},padding:{type:"object",default:{desktop:{top:20,right:20,bottom:20,left:20,unit:"px"},tablet:{top:"",right:"",bottom:"",left:"",unit:"px"},mobile:{top:"",right:"",bottom:"",left:"",unit:"px"}}},margin:{type:"object",default:{desktop:{top:0,right:0,bottom:30,left:0,unit:"px",isLinked:!1},tablet:{top:"",right:"",bottom:"",left:"",unit:"px"},mobile:{top:"",right:"",bottom:"",left:"",unit:"px"}}},titleTypography:{type:"object",default:{fontFamily:"",fontSize:{desktop:{value:18,unit:"px"},tablet:{value:"",unit:"px"},mobile:{value:"",unit:"px"}},fontWeight:"600",fontStyle:"normal",textTransform:"none",textDecoration:"none",lineHeight:{desktop:{value:1.5,unit:"em"},tablet:{value:"",unit:"em"},mobile:{value:"",unit:"em"}},letterSpacing:{desktop:{value:"",unit:"px"},tablet:{value:"",unit:"px"},mobile:{value:"",unit:"px"}}}},contentTypography:{type:"object",default:{fontFamily:"",fontSize:{desktop:{value:16,unit:"px"},tablet:{value:"",unit:"px"},mobile:{value:"",unit:"px"}},fontWeight:"",fontStyle:"normal",textTransform:"",textDecoration:"",lineHeight:{desktop:{value:1.5,unit:"em"},tablet:{value:"",unit:"em"},mobile:{value:"",unit:"em"}},letterSpacing:{desktop:{value:"",unit:"px"},tablet:{value:"",unit:"px"},mobile:{value:"",unit:"px"}}}},iconPosition:{type:"string",default:"right"},iconColor:{type:"string",default:""},iconHoverColor:{type:"string",default:""},iconActiveColor:{type:"string",default:"#1e73be"},iconSize:{type:"object",default:{desktop:16,tablet:"",mobile:""}},animation:{type:"string",default:"none"},animationDuration:{type:"string",default:"normal"},animationDelay:{type:"number",default:""},allowMultipleOpen:{type:"boolean",default:!1},iconType:{type:"string",default:"plusMinus"},titleTag:{type:"string",default:"h3"},questionPrefix:{type:"string",default:""},questionPrefixColor:{type:"string",default:""},answerPrefix:{type:"string",default:""},answerPrefixColor:{type:"string",default:""},layout:{type:"string",default:"boxed"},itemsSpacing:{type:"object",default:{desktop:16,tablet:"",mobile:""}},schemaType:{type:"string",default:"FAQPage"},schemaName:{type:"string",default:""},position:{type:"string",default:"default"},horizontalOrientation:{type:"string",default:"left"},horizontalOffset:{type:"object",default:{desktop:{value:0,unit:"px"},tablet:{value:"",unit:"px"},mobile:{value:"",unit:"px"}}},verticalOrientation:{type:"string",default:"top"},verticalOffset:{type:"object",default:{desktop:{value:0,unit:"px"},tablet:{value:"",unit:"px"},mobile:{value:"",unit:"px"}}},zIndex:{type:"number",default:""},transform:{type:"object",default:{rotate:{desktop:"",tablet:"",mobile:""},rotate3d:!1,rotateX:{desktop:"",tablet:"",mobile:""},rotateY:{desktop:"",tablet:"",mobile:""},perspective:{desktop:"",tablet:"",mobile:""},offsetX:{desktop:{value:"",unit:"px"},tablet:{value:"",unit:"px"},mobile:{value:"",unit:"px"}},offsetY:{desktop:{value:"",unit:"px"},tablet:{value:"",unit:"px"},mobile:{value:"",unit:"px"}},keepProportions:!0,scale:{desktop:"",tablet:"",mobile:""},scaleX:{desktop:"",tablet:"",mobile:""},scaleY:{desktop:"",tablet:"",mobile:""},skewX:{desktop:"",tablet:"",mobile:""},skewY:{desktop:"",tablet:"",mobile:""},flipHorizontal:!1,flipVertical:!1,xAnchor:{desktop:"center",tablet:"",mobile:""},yAnchor:{desktop:"center",tablet:"",mobile:""},transitionDuration:""}},transformHover:{type:"object",default:{rotate:{desktop:"",tablet:"",mobile:""},rotate3d:!1,rotateX:{desktop:"",tablet:"",mobile:""},rotateY:{desktop:"",tablet:"",mobile:""},perspective:{desktop:"",tablet:"",mobile:""},offsetX:{desktop:{value:"",unit:"px"},tablet:{value:"",unit:"px"},mobile:{value:"",unit:"px"}},offsetY:{desktop:{value:"",unit:"px"},tablet:{value:"",unit:"px"},mobile:{value:"",unit:"px"}},keepProportions:!0,scale:{desktop:"",tablet:"",mobile:""},scaleX:{desktop:"",tablet:"",mobile:""},scaleY:{desktop:"",tablet:"",mobile:""},skewX:{desktop:"",tablet:"",mobile:""},skewY:{desktop:"",tablet:"",mobile:""},flipHorizontal:!1,flipVertical:!1,xAnchor:{desktop:"center",tablet:"",mobile:""},yAnchor:{desktop:"center",tablet:"",mobile:""},transitionDuration:""}}},example:{attributes:{items:[{id:"faq-item-1",title:C("What is a frequently asked question?","digiblocks"),content:C("A frequently asked question (FAQ) is a question that is commonly asked by users or customers.","digiblocks"),isOpen:!0},{id:"faq-item-2",title:C("How do I add more questions?","digiblocks"),content:C('Click the "Add FAQ Item" button to add more questions and answers.',"digiblocks"),isOpen:!1}],layout:"boxed",titleColor:"",titleActiveColor:"#1e73be",backgroundColor:"#ffffff"}},variations:[{name:"default",isDefault:!0,scope:["inserter"],attributes:{items:[{...Ne[0],title:C("What is a frequently asked question?","digiblocks"),content:C("A frequently asked question (FAQ) is a question that is commonly asked by users or customers. FAQs are typically displayed in a list with their answers to help visitors find information quickly.","digiblocks")},{...Ne[1],title:C("How do I add more questions and answers?","digiblocks"),content:C('Simply click the "Add FAQ Item" button below to add more questions and answers to your FAQ section. You can also reorder, edit, or remove existing items using the control buttons.',"digiblocks")}]}}],edit:Ue,save:Je});})();
