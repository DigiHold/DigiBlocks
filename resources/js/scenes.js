/**
 * Motion of the scenes. It runs on the site only, on pages that hold a scene,
 * and never for people who ask for less motion: the page then shows its plain
 * layout, and its links jump. The browser keeps its own scroll; positions tied to it are eased so
 * they never jump. No library.
 */
( () => {
	const root = document.documentElement;

	/* A link to a scene of this page scrolls to it, in the preview of a draft too, and closes the menu of the phone. */

	const sceneAt = ( hash ) => {
		const scene = hash.length > 1 && document.getElementById( decodeURIComponent( hash.slice( 1 ) ) );
		return scene && scene.classList.contains( 'dgs' ) ? scene : null;
	};
	const goTo = ( scene, behavior ) => {
		// A pinned scene does not say where it starts, so its place is read without the pins.
		root.classList.add( 'dgm-flat' );
		const top = scene.getBoundingClientRect().top + window.scrollY;
		root.classList.remove( 'dgm-flat' );
		window.scrollTo( { top, behavior } );
	};
	document.addEventListener( 'click', ( event ) => {
		const link = event.target.closest?.( 'a[href*="#"]' );
		const scene = link && link.origin === window.location.origin && link.pathname === window.location.pathname && sceneAt( link.hash );
		if ( ! scene || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey ) {
			return;
		}
		event.preventDefault();
		link.closest( '.is-menu-open' )?.querySelector( '.wp-block-navigation__responsive-container-close' )?.click();
		window.history.replaceState( null, '', link.hash );
		goTo( scene, root.classList.contains( 'dgm' ) ? 'smooth' : 'instant' );
	} );

	if ( ! root.classList.contains( 'dgm' ) ) {
		return;
	}
	root.classList.add( 'dgm-ready' );
	const wide = window.matchMedia( '(min-width: 992px)' );
	const pointer = window.matchMedia( '(hover: hover) and (pointer: fine)' );
	const all = ( selector, from = document ) => [ ...from.querySelectorAll( selector ) ];
	const clamp = ( value, low = 0, high = 1 ) => Math.min( high, Math.max( low, value ) );

	/* Lines: a text is cut where the browser wrapped it, each line rises behind its own edge, then the text gets its markup back. */

	const splitWords = ( node, wrap ) => {
		[ ...node.childNodes ].forEach( ( child ) => {
			if ( 3 === child.nodeType ) {
				const piece = document.createDocumentFragment();
				// A no break space keeps its two words in one piece.
				child.textContent.split( /([ \t\n\r]+)/ ).forEach( ( bit ) => {
					if ( bit.trim() ) {
						const word = document.createElement( 'span' );
						word.className = 'dgm-word';
						word.textContent = bit;
						piece.append( word );
						wrap.push( word );
					} else if ( bit ) {
						piece.append( ' ' );
					}
				} );
				child.replaceWith( piece );
			} else if ( 1 === child.nodeType && 'BR' !== child.tagName ) {
				splitWords( child, wrap );
			}
		} );
	};

	const textOf = ( element ) => ( element.classList.contains( 'digiblocks-heading' ) ? element.querySelector( '.digiblocks-heading-text' ) || element : element );

	const riseLines = ( element, late = 0 ) => {
		const text = textOf( element );
		const before = text.innerHTML;
		const words = [];
		splitWords( text, words );
		const rows = [];
		let top = null;
		words.forEach( ( word ) => {
			const at = word.offsetTop;
			if ( null === top || Math.abs( at - top ) > word.offsetHeight * 0.4 ) {
				rows.push( [] );
				top = at;
			}
			rows[ rows.length - 1 ].push( word.textContent );
		} );
		if ( text.children.length !== words.length && ! /^[^<]*(?:<br\s*\/?>[^<]*)*$/.test( before ) ) {
			// Markup of its own inside the text (a link, a unit in small): it appears in one piece.
			text.innerHTML = `<span class="dgm-line"><span>${ before }</span></span>`;
		} else {
			text.textContent = '';
			rows.forEach( ( row, i ) => {
				const line = document.createElement( 'span' );
				const inner = document.createElement( 'span' );
				line.className = 'dgm-line';
				inner.style.setProperty( '--i', i );
				inner.style.setProperty( '--late', `${ late }s` );
				inner.textContent = row.join( ' ' ) + ( i < rows.length - 1 ? ' ' : '' );
				line.append( inner );
				text.append( line );
			} );
		}
		void text.offsetHeight;
		element.classList.add( 'is-in' );
		window.setTimeout( () => {
			text.innerHTML = before;
		}, 1500 + rows.length * 90 + late * 1000 );
	};

	/* Figures count up to the number written in the page. */

	const count = ( element ) => {
		const text = textOf( element );
		const node = [ ...text.childNodes ].find( ( child ) => 3 === child.nodeType && /\d/.test( child.textContent ) );
		const found = node && node.textContent.match( /\d+(?:[.,]\d+)?/ );
		if ( ! found ) {
			return;
		}
		const full = node.textContent;
		const goal = parseFloat( found[ 0 ].replace( ',', '.' ) );
		const digits = ( found[ 0 ].split( /[.,]/ )[ 1 ] || '' ).length;
		const mark = found[ 0 ].includes( ',' ) ? ',' : '.';
		text.style.fontVariantNumeric = 'tabular-nums';
		const start = performance.now();
		const step = ( now ) => {
			const t = clamp( ( now - start ) / 1600 );
			const value = goal * ( 1 - Math.pow( 1 - t, 4 ) );
			node.textContent = t < 1 ? full.replace( found[ 0 ], value.toFixed( digits ).replace( '.', mark ) ) : full;
			if ( t < 1 ) {
				requestAnimationFrame( step );
			} else {
				text.style.fontVariantNumeric = '';
			}
		};
		requestAnimationFrame( step );
	};

	/* What enters once. */

	const enter = ( element ) => {
		if ( element.classList.contains( 'is-in' ) ) {
			return;
		}
		if ( element.classList.contains( 'dgm-lines' ) ) {
			const opener = element.closest( '.dgs-opener' );
			riseLines( element, opener && ! element.classList.contains( 'digiblocks-heading' ) ? 0.45 : 0 );
		} else {
			element.classList.add( 'is-in' );
			if ( element.classList.contains( 'dgm-count' ) ) {
				count( element );
			}
			if ( element.classList.contains( 'dgm-land' ) ) {
				window.setTimeout( () => element.classList.add( 'is-set' ), 1900 );
			}
		}
	};
	const seen = new IntersectionObserver(
		( entries ) =>
			entries.forEach( ( entry ) => {
				// What is already above the screen appears at once, without waiting for a scroll back.
				if ( entry.isIntersecting || entry.boundingClientRect.bottom < 0 ) {
					seen.unobserve( entry.target );
					enter( entry.target );
				}
			} ),
		{ rootMargin: '0px 0px -12% 0px' }
	);
	all( '.dgm-draw' ).forEach( ( element ) => {
		element.style.setProperty( '--rule', getComputedStyle( element ).getPropertyValue( 'border-left-color' ) );
		element.style.setProperty( '--i', [ ...element.parentNode.children ].filter( ( child ) => child.classList.contains( 'dgm-draw' ) ).indexOf( element ) );
	} );

	/* What follows the scroll: each entry reads its place, then moves toward it. */

	/* A photograph that opens is clipped to nothing, which an observer can miss: its box is read with the scroll. */

	let closed = [];
	const openPhotos = () => {
		const ready = closed.filter( ( element ) => {
			const box = element.getBoundingClientRect();
			return box.top < height * ( element.closest( '.dgs-opener' ) ? 1 : 0.88 ) && box.left < window.innerWidth;
		} );
		closed = closed.filter( ( element ) => ! ready.includes( element ) );
		ready.forEach( enter );
	};

	const tied = [];
	const follow = ( element, read, write, ease = 0.16 ) => tied.push( { element, read, write, ease, now: null } );
	let height = window.innerHeight;

	all( '.dgm-grow' ).forEach( ( element ) => follow( element, ( box ) => clamp( ( height - box.top ) / ( height * 0.92 ) - 0.12 ), ( value ) => element.style.setProperty( '--p', value.toFixed( 4 ) ) ) );
	all( '.dgm-drift' ).forEach( ( element ) => follow( element.parentNode, ( box ) => clamp( ( height - box.top ) / ( height + box.height ) ), ( value ) => element.style.setProperty( '--q', value.toFixed( 4 ) ) ) );
	all( '.dgm-window' ).forEach( ( element ) => follow( element, ( box ) => clamp( -box.top / ( ( box.height - height ) * 0.82 ) ), ( value ) => element.style.setProperty( '--p', value.toFixed( 4 ) ), 0.24 ) );
	all( '.dgm-float' ).forEach( ( element ) => follow( element.parentNode, ( box ) => clamp( ( height - box.top ) / ( height + box.height ) ), ( value ) => element.style.setProperty( '--f', value.toFixed( 4 ) ), 0.12 ) );
	all( '.dgm-land' ).forEach( ( element ) => follow( element.closest( '.dgs' ), ( box ) => clamp( -box.top / height ), ( value ) => element.style.setProperty( '--q', value.toFixed( 4 ) ) ) );

	all( '.dgm-orbit, .dgm-cut, .dgm-apart' ).forEach( ( element ) => follow( element.closest( '.dgs' ), ( box ) => clamp( -box.top / height ), ( value ) => element.style.setProperty( '--q', value.toFixed( 4 ) ) ) );
	all( '.dgm-wall .dgs-brick' ).forEach( ( element, i ) => element.style.setProperty( '--i', i ) );

	all( '.dgm-lit' ).forEach( ( element ) => {
		const words = [];
		splitWords( textOf( element ), words );
		follow( element, ( box ) => clamp( ( height * 0.82 - box.top ) / ( box.height + height * 0.34 ) ), ( value ) => {
			const lit = Math.round( value * words.length );
			words.forEach( ( word, i ) => word.classList.toggle( 'is-lit', i < lit ) );
		} );
	} );

	all( '.dgm-stack' ).forEach( ( element ) => {
		const bands = all( '.dgs-band', element );
		bands.slice( 0, -1 ).forEach( ( band, i ) => follow( bands[ i + 1 ], ( box ) => clamp( 1 - box.top / height ), ( value ) => band.firstElementChild.style.setProperty( '--p', value.toFixed( 4 ) ), 0.3 ) );
	} );

	/* A film: the edge of the next photograph moves exactly with the page, so this one is not eased. */

	all( '.dgm-chapters' ).forEach( ( element ) => {
		const frames = all( '.dgs-frame', element );
		const line = document.createElement( 'div' );
		line.className = 'dgs-progress';
		line.setAttribute( 'aria-hidden', 'true' );
		line.append( ...frames.map( () => document.createElement( 'i' ) ) );
		element.firstElementChild.append( line );
		const words = all( '.dgs-chapter', element );
		words.forEach( ( chapter, i ) => {
			if ( i ) {
				// One screen of scroll wipes a photograph with its words, then they rest for almost half a screen.
				follow( element, ( box ) => clamp( ( -box.top - ( box.height / words.length ) * i + height ) / height ), ( value ) => {
					frames[ i ].style.setProperty( '--p', value.toFixed( 4 ) );
					chapter.style.setProperty( '--p', value.toFixed( 4 ) );
					words[ i - 1 ].style.setProperty( '--out', value.toFixed( 4 ) );
				}, 1 );
			}
			follow( element, ( box ) => clamp( ( -box.top / Math.max( box.height - height, 1 ) ) * frames.length - i ), ( value ) => line.children[ i ].style.setProperty( '--p', value.toFixed( 4 ) ), 0.3 );
		} );
	} );

	all( '.dgm-index' ).forEach( ( element ) => {
		const frames = all( '.dgs-frame', element );
		const lines = all( '.dgs-line', element );
		let current = -1;
		let pointed = false;
		const show = ( at ) => {
			if ( at === current ) {
				return;
			}
			const previous = current;
			current = at;
			lines.forEach( ( line, i ) => line.classList.toggle( 'is-on', i === at ) );
			frames.forEach( ( frame, i ) => {
				frame.style.zIndex = i === at ? 2 : i === previous ? 1 : 0;
				// The photograph that leaves stays under the one that opens.
				frame.classList.toggle( 'is-on', i === at || i === previous );
			} );
		};
		show( 0 );
		if ( pointer.matches ) {
			lines.forEach( ( line, i ) => line.addEventListener( 'pointerenter', () => {
				pointed = true;
				show( i );
			} ) );
			window.addEventListener( 'wheel', () => {
				pointed = false;
			}, { passive: true } );
		}
		follow( element, ( box ) => {
			if ( ! pointed ) {
				show( Math.min( lines.length - 1, Math.floor( clamp( -box.top / Math.max( box.height - height, 1 ) ) * lines.length ) ) );
			}
			return 0;
		}, () => {} );
	} );

	/* How a scene gives way to the next one. Under a cover, it stops when its end is on the screen and rests there long enough to be read. */

	const sizes = new ResizeObserver( ( entries ) =>
		entries.forEach( ( { target } ) => {
			const tall = target.offsetHeight;
			// A film rests by itself, and an opening that fits the screen has been read before the first scroll.
			const read = target.classList.contains( 'dgs-full' ) || ( target.classList.contains( 'dgs-opener' ) && tall <= height * 1.05 );
			target.style.setProperty( '--tall', `${ tall }px` );
			target.style.setProperty( '--rest', `${ read ? 0 : Math.round( Math.min( height * 0.36, tall * 0.4 ) ) }px` );
		} )
	);
	const placeOf = ( element ) => {
		let top = -window.scrollY;
		for ( let node = element; node; node = node.offsetParent ) {
			top += node.offsetTop;
		}
		return top;
	};
	const scenes = all( '.dgs' );
	scenes.forEach( ( element, i ) => {
		const next = element.nextElementSibling;
		const passage = [ 'cover', 'recede', 'uncover', 'melt', 'frame' ].find( ( name ) => element.classList.contains( `dgs-pass-${ name }` ) );
		if ( ! passage || ! next?.classList.contains( 'dgs' ) ) {
			return;
		}
		if ( 'cover' === passage || 'recede' === passage ) {
			element.classList.add( 'dgm-under' );
			next.classList.add( 'dgm-over' );
			sizes.observe( element );
			follow( next, ( box ) => clamp( 1 - box.top / height ), ( value ) => element.style.setProperty( '--under', value.toFixed( 4 ) ), 0.4 );
		} else if ( 'uncover' === passage ) {
			// The next scene waits behind this one, and never leaves an empty band under itself.
			element.style.zIndex = scenes.length - i;
			next.classList.add( 'dgm-behind' );
			follow( next, () => {
				const top = clamp( placeOf( next ), 0, height );
				return Math.min( top * 0.55, Math.max( 0, top + next.offsetHeight - height ) );
			}, ( value ) => {
				next.style.setProperty( '--behind', `${ ( -value ).toFixed( 1 ) }px` );
				next.style.setProperty( '--shade', ( value / height ).toFixed( 4 ) );
			}, 1 );
		} else {
			element.classList.add( `dgm-${ passage }-out` );
			next.classList.add( `dgm-${ passage }-in` );
			follow( next, ( box ) => clamp( 1 - box.top / height ), ( value ) => {
				element.style.setProperty( '--leave', value.toFixed( 4 ) );
				next.style.setProperty( '--come', value.toFixed( 4 ) );
			}, 0.3 );
		}
	} );

	/* Movement inside the scenes, for the sites whose scenes follow each other simply. Films and galleries already have their own. */

	all( '.dgs-pass-lift, .dgs-pass-slide, .dgs-pass-focus, .dgs-pass-slats' ).forEach( ( element ) => {
		if ( ! element.matches( '.dgs-full, .dgs-opener, .dgs-screen, .dgm-rail, .dgm-stack, .dgs-marquee' ) ) {
			[ ...element.firstElementChild.children ].forEach( ( cell, i ) => {
				cell.classList.add( 'dgm-enter' );
				cell.style.setProperty( '--side', i % 2 ? 1 : -1 );
				// The place of a cell is read on its scene, since the cell itself is moved.
				follow( cell, () => clamp( ( height - placeOf( cell ) ) / ( height * 0.5 ) ), ( value ) => cell.style.setProperty( '--e', value.toFixed( 4 ) ), 0.14 );
			} );
		}
	} );

	if ( document.querySelector( '.dgs-pass-lean' ) ) {
		let last = window.scrollY;
		let lean = 0;
		let live = false;
		const step = () => {
			const y = window.scrollY;
			lean += ( clamp( ( y - last ) / 90, -1, 1 ) - lean ) * 0.12;
			last = y;
			live = Math.abs( lean ) > 0.002;
			root.style.setProperty( '--lean', live ? lean.toFixed( 4 ) : 0 );
			if ( live ) {
				requestAnimationFrame( step );
			}
		};
		window.addEventListener( 'scroll', () => {
			if ( ! live ) {
				live = true;
				requestAnimationFrame( step );
			}
		}, { passive: true } );
	}

	all( '.dgm-rail' ).forEach( ( element ) => {
		const track = element.querySelector( '.digiblocks-container-inner' );
		let travel = 0;
		const measure = () => {
			element.classList.remove( 'is-live' );
			if ( ! wide.matches ) {
				return;
			}
			track.scrollLeft = 0;
			element.classList.add( 'is-live' );
			travel = Math.max( 0, track.scrollWidth - document.documentElement.clientWidth );
			element.style.setProperty( '--long', `${ height + travel }px` );
		};
		measure();
		window.addEventListener( 'resize', measure );
		window.addEventListener( 'load', measure );
		follow( element, ( box ) => ( wide.matches ? clamp( -box.top / Math.max( travel, 1 ) ) : 0 ), ( value ) => element.style.setProperty( '--x', `${ ( -value * travel ).toFixed( 1 ) }px` ), 0.22 );
	} );

	/* What runs without end goes faster while the page scrolls, and rests out of sight. */

	const loop = ( element, lap, write ) => {
		let at = 0;
		let speed = 0;
		let last = window.scrollY;
		let time = 0;
		let live = false;
		const run = ( now ) => {
			if ( ! live ) {
				return;
			}
			const passed = Math.min( 50, now - time );
			time = now;
			speed += ( Math.abs( window.scrollY - last ) * 0.02 - speed ) * 0.08;
			last = window.scrollY;
			// One lap ends where the next one starts, after the space between two pieces.
			at = ( at + passed * ( 0.07 + speed ) ) % ( lap.nextElementSibling.offsetLeft - lap.offsetLeft );
			write( at );
			requestAnimationFrame( run );
		};
		new IntersectionObserver( ( entries ) => {
			const was = live;
			live = entries[ 0 ].isIntersecting;
			if ( live && ! was ) {
				time = performance.now();
				requestAnimationFrame( run );
			}
		} ).observe( element );
	};

	/* The moving line repeats itself. */

	all( '.dgm-marquee' ).forEach( ( element ) => {
		const text = textOf( element );
		const lap = document.createElement( 'span' );
		lap.className = 'dgm-lap';
		lap.append( ...text.childNodes );
		lap.append( ' /' );
		lap.lastChild.replaceWith( Object.assign( document.createElement( 'span' ), { className: 'dgs-dot', textContent: ' /' } ) );
		text.append( lap );
		const laps = Math.max( 2, Math.ceil( ( window.innerWidth * 2 ) / Math.max( lap.offsetWidth, 200 ) ) );
		for ( let i = 1; i < laps; i++ ) {
			const copy = lap.cloneNode( true );
			copy.setAttribute( 'aria-hidden', 'true' );
			text.append( copy );
		}
		loop( element, lap, ( at ) => {
			text.style.transform = `translate3d(${ -at }px, 0, 0)`;
		} );
	} );

	/* So do the photographs of an opening. */

	all( '.dgm-run' ).forEach( ( element ) => {
		const lap = document.createElement( 'div' );
		lap.className = 'dgm-lap';
		lap.append( ...element.children );
		all( 'img', lap ).forEach( ( image ) => {
			image.loading = 'eager';
		} );
		element.append( lap );
		const copy = lap.cloneNode( true );
		copy.setAttribute( 'aria-hidden', 'true' );
		element.append( copy );
		loop( element, lap, ( at ) => {
			lap.style.transform = copy.style.transform = `translate3d(${ -at }px, 0, 0)`;
		} );
	} );

	/* Buttons lean toward the pointer. */

	if ( pointer.matches ) {
		all( '.dgm-magnet' ).forEach( ( element ) => {
			element.addEventListener( 'pointermove', ( event ) => {
				const box = element.getBoundingClientRect();
				element.style.setProperty( '--mx', `${ ( ( event.clientX - box.left - box.width / 2 ) * 0.22 ).toFixed( 1 ) }px` );
				element.style.setProperty( '--my', `${ ( ( event.clientY - box.top - box.height / 2 ) * 0.32 ).toFixed( 1 ) }px` );
			} );
			element.addEventListener( 'pointerleave', () => {
				element.style.setProperty( '--mx', '0px' );
				element.style.setProperty( '--my', '0px' );
			} );
		} );
	}

	/* The header of the site leaves while the visitor goes down, and comes back on the way up. */

	const header = document.querySelector( '.dgs-header' );
	let lastY = window.scrollY;
	const moveHeader = () => {
		if ( ! header ) {
			return;
		}
		const y = window.scrollY;
		header.classList.toggle( 'is-away', y > lastY && y > 240 );
		header.classList.toggle( 'is-solid', y > 60 );
		lastY = y;
	};

	let asked = false;
	const tick = () => {
		asked = false;
		let moving = false;
		openPhotos();
		// Every place is read before anything is written, so the browser lays the page out once.
		const boxes = tied.map( ( one ) => one.element.getBoundingClientRect() );
		tied.forEach( ( one, i ) => {
			const box = boxes[ i ];
			if ( null !== one.now && ( box.top > height * 1.6 || box.bottom < -height * 0.6 ) ) {
				return;
			}
			const goal = one.read( box );
			const next = null === one.now ? goal : one.now + ( goal - one.now ) * one.ease;
			const settled = Math.abs( goal - next ) < 0.0006;
			const value = settled ? goal : next;
			if ( value !== one.now ) {
				one.now = value;
				one.write( value );
			}
			moving = moving || ! settled;
		} );
		if ( moving ) {
			ask();
		}
	};
	const ask = () => {
		if ( ! asked ) {
			asked = true;
			requestAnimationFrame( tick );
		}
	};
	window.addEventListener( 'scroll', () => {
		moveHeader();
		ask();
	}, { passive: true } );
	window.addEventListener( 'resize', () => {
		height = window.innerHeight;
		ask();
	} );

	/* Lines are measured with the real fonts, or after a short wait when they are slow. */

	Promise.race( [ document.fonts ? document.fonts.ready : Promise.resolve(), new Promise( ( done ) => window.setTimeout( done, 1200 ) ) ] ).then( () => {
		all( '.dgm-lines, .dgm-land, .dgm-draw, .dgm-count, .dgm-cut, .dgm-apart, .dgm-wall' ).forEach( ( element ) => seen.observe( element ) );
		closed = all( '.dgm-open' );
		const scene = sceneAt( window.location.hash );
		if ( scene ) {
			goTo( scene, 'instant' );
		}
		moveHeader();
		tick();
	} );
} )();
