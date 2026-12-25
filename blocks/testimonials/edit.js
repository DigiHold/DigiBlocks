/**
 * WordPress dependencies
 */
const { __, _x } = wp.i18n;
const {
    useBlockProps,
    RichText,
    InspectorControls,
    PanelColorSettings,
    MediaUpload,
    MediaUploadCheck,
} = wp.blockEditor;
const {
	TextControl,
	BaseControl,
    SelectControl,
    RangeControl,
    ToggleControl,
    Button,
    TabPanel,
    Tooltip,
    __experimentalToggleGroupControl: ToggleGroupControl,
    __experimentalToggleGroupControlOption: ToggleGroupControlOption,
} = wp.components;
const { useState, useEffect, useRef } = wp.element;

/**
 * Internal dependencies
 */
const { useBlockId, getDimensionCSS, animations, animationPreview } = digi.utils;
const { tabIcons } = digi.icons;
const { ResponsiveControl, DimensionControl, TypographyControl, ResponsiveRangeControl, BoxShadowControl, CustomTabPanel, TabPanelBody, TransformControl } = digi.components;

/**
 * Edit function for the Testimonials block
 */
const TestimonialsEdit = ({ attributes, setAttributes, clientId }) => {
    const {
        id,
        anchor,
		visibility,
        customClasses,
        testimonials,
        columns,
        nameColor,
        nameHoverColor,
        positionColor,
        contentColor,
        backgroundColor,
        backgroundHoverColor,
        quoteIconColor,
        ratingColor,
        borderStyle,
        borderWidth,
        borderRadius,
        borderColor,
        boxShadow,
        boxShadowHover,
        padding,
        margin,
        contentTypography,
        headingTypography,
        textTypography,
        imageSize,
        quoteIconSize,
        showRating,
        showQuoteIcon,
        animation,
		animationDuration,
		animationDelay,
        align,
        itemSpacing,
        position,
        horizontalOrientation,
        horizontalOffset,
        verticalOrientation,
        verticalOffset,
        zIndex,
		transform,
        transformHover,
    } = attributes;

	// Create unique class
	useBlockId( id, clientId, setAttributes );

	const getVal = (obj, device) => {
		if (!obj || typeof obj !== 'object') return null;

		const isEmpty = (val) => {
			if (val === '' || val === undefined || val === null) return true;
			if (typeof val === 'object' && val !== null) {
				return val.value === '' || val.value === undefined || val.value === null;
			}
			return false;
		};

		if (device === 'mobile') {
			return !isEmpty(obj.mobile) ? obj.mobile :
				!isEmpty(obj.tablet) ? obj.tablet :
				obj.desktop;
		}
		if (device === 'tablet') {
			return !isEmpty(obj.tablet) ? obj.tablet : obj.desktop;
		}
		return obj.desktop;
	};

    // State for active tab
    const [activeTab, setActiveTab] = useState(() => {
		// Try to get the saved tab for this block
		if (window.digi.uiState) {
			const savedTab = window.digi.uiState.getActiveTab(clientId);
			if (savedTab) return savedTab;
		}
		return "options"; // Default fallback
	});

    // Use global responsive state for local rendering instead of local state
    const [localActiveDevice, setLocalActiveDevice] = useState(window.digi.responsiveState.activeDevice);
    
    // State for animation preview
    const [isAnimating, setIsAnimating] = useState(false);
    
    // Subscribe to global device state changes
    useEffect(() => {
        const unsubscribe = window.digi.responsiveState.subscribe((device) => {
            setLocalActiveDevice(device);
        });
        
        // Cleanup subscription on unmount
        return unsubscribe;
    }, []);
    
    // Use useEffect to set the ID only once when component mounts
    useEffect(() => {
        // Initialize testimonials with IDs if needed
        if (testimonials && testimonials.length > 0) {
            const updatedTestimonials = testimonials.map((item, index) => {
                if (!item.id) {
                    return { ...item, id: `testimonial-${clientId.substr(0, 8)}-${index}` };
                }
                return item;
            });
            
            if (JSON.stringify(updatedTestimonials) !== JSON.stringify(testimonials)) {
                setAttributes({ testimonials: updatedTestimonials });
            }
        }
    }, [clientId, testimonials, setAttributes]);

    // Use ref
	const previewTimeoutRef = useRef(null);

	// Effect to trigger animation preview when animation attribute changes
	useEffect(() => {
		if (animation && animation !== 'none') {
			const timeoutId = setTimeout(() => {
				animationPreview(id, animation, animations, previewTimeoutRef, animationDuration, animationDelay);
			}, 100);
			return () => clearTimeout(timeoutId);
		}
	}, [animation]);

	// Button click handler
	const handlePreviewClick = () => {
		animationPreview(id, animation, animations, previewTimeoutRef, animationDuration, animationDelay);
	};

    // Border style options
    const borderStyleOptions = [
        { label: __("Default", "digiblocks"), value: "default" },
        { label: __("None", "digiblocks"), value: "none" },
        { label: __("Solid", "digiblocks"), value: "solid" },
        { label: __("Dotted", "digiblocks"), value: "dotted" },
        { label: __("Dashed", "digiblocks"), value: "dashed" },
        { label: __("Double", "digiblocks"), value: "double" },
        { label: __("Groove", "digiblocks"), value: "groove" },
        { label: __("Inset", "digiblocks"), value: "inset" },
        { label: __("Outset", "digiblocks"), value: "outset" },
        { label: __("Ridge", "digiblocks"), value: "ridge" },
    ];

    // Animation options
    const animationOptions = [
        { label: _x("None", "animation", "digiblocks"), value: "none" },
        ...Object.keys(animations).map((animation) => ({
            label: animation
                .replace(/-/g, " ")
                .replace(/\b\w/g, (l) => l.toUpperCase()),
            value: animation,
        })),
    ];

    // Define the tabs for our custom tab panel
    const tabList = [
        { 
            name: 'options', 
            title: __('Options', 'digiblocks'),
            icon: tabIcons.optionsIcon
        },
        { 
            name: 'style', 
            title: __('Style', 'digiblocks'),
            icon: tabIcons.styleIcon
        },
        { 
            name: 'advanced', 
            title: __('Advanced', 'digiblocks'),
            icon: tabIcons.advancedIcon
        }
    ];

    // Tabs for normal/hover states
    const stateTabList = [
        {
            name: 'normal',
            title: __('Normal', 'digiblocks'),
            className: 'digiblocks-tab-1 normal'
        },
        {
            name: 'hover',
            title: __('Hover', 'digiblocks'),
            className: 'digiblocks-tab-2 hover'
        }
    ];

    // Add item function
    const addNewTestimonial = () => {
        const newTestimonialIndex = testimonials.length;
        const newTestimonial = {
            id: `testimonial-${clientId.substr(0, 8)}-${newTestimonialIndex}`,
            name: __('New Name', 'digiblocks'),
            position: _x('Position', 'job title', 'digiblocks'),
            company: __('Company', 'digiblocks'),
            content: __('Add your testimonial content here...', 'digiblocks'),
            imageUrl: '',
            imageId: '',
            rating: 5
        };
        
        setAttributes({
            testimonials: [...testimonials, newTestimonial]
        });
    };

    // Remove item function
    const removeTestimonial = (index) => {
        const newTestimonials = [...testimonials];
        newTestimonials.splice(index, 1);
        setAttributes({
            testimonials: newTestimonials
        });
    };

    // Duplicate item function
    const duplicateTestimonial = (index) => {
        const itemToDuplicate = testimonials[index];
        const timestamp = Date.now();
        const newTestimonial = {
            ...itemToDuplicate,
            id: `testimonial-${clientId.substr(0, 8)}-${timestamp}`,
        };
        
        const newTestimonials = [...testimonials];
        newTestimonials.splice(index + 1, 0, newTestimonial);
        setAttributes({
            testimonials: newTestimonials
        });
    };

    // Move item up function
    const moveTestimonialUp = (index) => {
        if (index === 0) return;
        
        const newTestimonials = [...testimonials];
        const item = newTestimonials[index];
        newTestimonials.splice(index, 1);
        newTestimonials.splice(index - 1, 0, item);
        
        setAttributes({
            testimonials: newTestimonials
        });
    };

    // Move item down function
    const moveTestimonialDown = (index) => {
        if (index === testimonials.length - 1) return;
        
        const newTestimonials = [...testimonials];
        const item = newTestimonials[index];
        newTestimonials.splice(index, 1);
        newTestimonials.splice(index + 1, 0, item);
        
        setAttributes({
            testimonials: newTestimonials
        });
    };

    // Update item name function
    const updateTestimonialName = (value, index) => {
        const newTestimonials = [...testimonials];
        newTestimonials[index].name = value;
        setAttributes({
            testimonials: newTestimonials
        });
    };

    // Update item position function
    const updateTestimonialPosition = (value, index) => {
        const newTestimonials = [...testimonials];
        newTestimonials[index].position = value;
        setAttributes({
            testimonials: newTestimonials
        });
    };

    // Update item company function
    const updateTestimonialCompany = (value, index) => {
        const newTestimonials = [...testimonials];
        newTestimonials[index].company = value;
        setAttributes({
            testimonials: newTestimonials
        });
    };

    // Update item content function
    const updateTestimonialContent = (value, index) => {
        const newTestimonials = [...testimonials];
        newTestimonials[index].content = value;
        setAttributes({
            testimonials: newTestimonials
        });
    };

    // Update item rating function
    const updateTestimonialRating = (value, index) => {
        const newTestimonials = [...testimonials];
        newTestimonials[index].rating = value;
        setAttributes({
            testimonials: newTestimonials
        });
    };

    // Update item image function
    const updateTestimonialImage = (media, index) => {
        const newTestimonials = [...testimonials];
        newTestimonials[index].imageUrl = media.url;
        newTestimonials[index].imageId = media.id;
        setAttributes({
            testimonials: newTestimonials
        });
    };

    // Generate rating stars
    const generateStars = (rating) => {
        const stars = [];
        for (let i = 1; i <= 5; i++) {
            stars.push(
                <span
                    key={i}
                    className={`digiblocks-rating-star ${i <= rating ? 'filled' : ''}`}
                    style={{ color: i <= rating ? ratingColor : '#e0e0e0' }}
                >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M3.612 15.443c-.386.198-.824-.149-.746-.592l.83-4.73L.173 6.765c-.329-.314-.158-.888.283-.95l4.898-.696L7.538.792c.197-.39.73-.39.927 0l2.184 4.327l4.898.696c.441.062.612.636.282.95l-3.522 3.356l.83 4.73c.078.443-.36.79-.746.592L8 13.187l-4.389 2.256z"></path></svg>
                </span>
            );
        }
        return stars;
    };

    const getMaxValue = (unit) => {
        switch (unit) {
            case '%':
                return 100;
            case 'em':
            case 'rem':
                return 50;
            case 'vw':
            case 'vh':
                return 100;
            default:
                return 2000;
        }
    };

    const getStepValue = (unit) => {
        switch (unit) {
            case '%':
            case 'vw':
            case 'vh':
                return 1;
            case 'em':
            case 'rem':
                return 0.1;
            default:
                return 1;
        }
    };

	const getTransformOrigin = (transform, device) => {
        const xMap = { left: '0%', center: '50%', right: '100%' };
        const yMap = { top: '0%', center: '50%', bottom: '100%' };
        
        const x = xMap[transform.xAnchor?.[device] || 'center'];
        const y = yMap[transform.yAnchor?.[device] || 'center'];
        
        return `${x} ${y}`;
    };

	const getTransformCSS = (transform, device) => {
		if (!transform) return '';
		
		const transforms = [];
		
		const getValue = (prop) => {
			if (!prop) return '';
			
			let val = prop[device];
			
			// Check if value is empty
			const isEmpty = (v) => {
				if (v === '' || v === undefined || v === null) return true;
				if (typeof v === 'object' && v !== null) {
					return v.value === '' || v.value === undefined || v.value === null;
				}
				return false;
			};
			
			// Tablet fallback to desktop
			if (device === 'tablet' && isEmpty(val)) {
				val = prop.desktop;
			}
			
			// Mobile fallback to tablet, then desktop
			if (device === 'mobile' && isEmpty(val)) {
				val = prop.tablet;
				if (isEmpty(val)) {
					val = prop.desktop;
				}
			}
			
			return typeof val === 'object' && val !== null ? (val.value !== undefined ? val.value : '') : val;
		};
		
		const rotateValue = getValue(transform.rotate);
		if (rotateValue !== '' && rotateValue !== undefined && rotateValue !== null) {
			if (transform.rotate3d) {
				const perspectiveValue = getValue(transform.perspective);
				if (perspectiveValue !== '' && perspectiveValue !== undefined && perspectiveValue !== null) {
					transforms.push(`perspective(${perspectiveValue}px)`);
				}
			}
			transforms.push(`rotate(${rotateValue}deg)`);
		}
		
		if (transform.rotate3d) {
			const rotateXValue = getValue(transform.rotateX);
			if (rotateXValue !== '' && rotateXValue !== undefined && rotateXValue !== null) {
				transforms.push(`rotateX(${rotateXValue}deg)`);
			}
			const rotateYValue = getValue(transform.rotateY);
			if (rotateYValue !== '' && rotateYValue !== undefined && rotateYValue !== null) {
				transforms.push(`rotateY(${rotateYValue}deg)`);
			}
		}
		
		const offsetXValue = transform.offsetX?.[device]?.value;
		const offsetYValue = transform.offsetY?.[device]?.value;
		const hasOffsetX = offsetXValue !== '' && offsetXValue !== undefined && offsetXValue !== null;
		const hasOffsetY = offsetYValue !== '' && offsetYValue !== undefined && offsetYValue !== null;
		
		if (hasOffsetX || hasOffsetY) {
			const x = hasOffsetX ? `${offsetXValue}${transform.offsetX[device].unit || 'px'}` : '0';
			const y = hasOffsetY ? `${offsetYValue}${transform.offsetY[device].unit || 'px'}` : '0';
			transforms.push(`translate(${x}, ${y})`);
		}
		
		if (transform.keepProportions) {
			const scaleValue = getValue(transform.scale);
			if (scaleValue !== '' && scaleValue !== undefined && scaleValue !== null && scaleValue != 1) {
				transforms.push(`scale(${scaleValue})`);
			}
		} else {
			const scaleXValue = getValue(transform.scaleX);
			const scaleYValue = getValue(transform.scaleY);
			const scaleX = (scaleXValue !== '' && scaleXValue !== undefined && scaleXValue !== null) ? scaleXValue : 1;
			const scaleY = (scaleYValue !== '' && scaleYValue !== undefined && scaleYValue !== null) ? scaleYValue : 1;
			if (scaleX != 1 || scaleY != 1) {
				transforms.push(`scale(${scaleX}, ${scaleY})`);
			}
		}
		
		const skewXValue = getValue(transform.skewX);
		if (skewXValue !== '' && skewXValue !== undefined && skewXValue !== null) {
			transforms.push(`skewX(${skewXValue}deg)`);
		}
		const skewYValue = getValue(transform.skewY);
		if (skewYValue !== '' && skewYValue !== undefined && skewYValue !== null) {
			transforms.push(`skewY(${skewYValue}deg)`);
		}
		
		if (transform.flipHorizontal) {
			transforms.push('scaleX(-1)');
		}
		if (transform.flipVertical) {
			transforms.push('scaleY(-1)');
		}
		
		return transforms.length > 0 ? transforms.join(' ') : '';
	};

    // Generate CSS for styling the Testimonials block
    const generateCSS = () => {
        const activeDevice = window.digi.responsiveState.activeDevice;
        
        // Border styles
        let borderCSS = '';
        if (borderStyle && borderStyle !== 'default' && borderStyle !== 'none') {
            borderCSS = `
                border-style: ${borderStyle};
                border-color: ${borderColor || '#e0e0e0'};
				${getDimensionCSS(borderWidth, 'border-width', activeDevice)}
				${getDimensionCSS(borderRadius, 'border-radius', activeDevice)}
            `;
        } else {
            borderCSS = 'border: none;';
        }
        
        // Box shadow
        let boxShadowCSS = 'box-shadow: none;';
        if (boxShadow && boxShadow.enable) {
            const inset = boxShadow.position === 'inset' ? 'inset ' : '';
            boxShadowCSS = `box-shadow: ${inset}${boxShadow.horizontal}px ${boxShadow.vertical}px ${boxShadow.blur}px ${boxShadow.spread}px ${boxShadow.color};`;
        }
        
        // Padding and margin
        const paddingCSS = `${getDimensionCSS(padding, 'padding', activeDevice)}`;
        const marginCSS = `${getDimensionCSS(margin, 'margin', activeDevice)}`;
        
        // Content typography CSS
        let contentTypographyCSS = '';
        if (contentTypography) {
            if (contentTypography.fontFamily) {
                contentTypographyCSS += `font-family: ${contentTypography.fontFamily};`;
            }
            
            const contentFontSize = getVal(contentTypography.fontSize, activeDevice);
			if (contentFontSize && contentFontSize.value !== "" && contentFontSize.value !== null && contentFontSize.value !== undefined) {
				contentTypographyCSS += `font-size: ${contentFontSize.value}${contentFontSize.unit !== null ? contentFontSize.unit : ''};`;
			}
            
            if (contentTypography.fontWeight) {
                contentTypographyCSS += `font-weight: ${contentTypography.fontWeight};`;
            }
            
            if (contentTypography.fontStyle) {
                contentTypographyCSS += `font-style: ${contentTypography.fontStyle};`;
            }
            
            if (contentTypography.textTransform) {
                contentTypographyCSS += `text-transform: ${contentTypography.textTransform};`;
            }
            
            if (contentTypography.textDecoration) {
                contentTypographyCSS += `text-decoration: ${contentTypography.textDecoration};`;
            }
            
            const contentLineHeight = getVal(contentTypography.lineHeight, activeDevice);
			if (contentLineHeight && contentLineHeight.value !== "" && contentLineHeight.value !== null && contentLineHeight.value !== undefined) {
				contentTypographyCSS += `line-height: ${contentLineHeight.value}${contentLineHeight.unit !== null ? contentLineHeight.unit : ''};`;
			}
			
			const contentLetterSpacing = getVal(contentTypography.letterSpacing, activeDevice);
			if (contentLetterSpacing && contentLetterSpacing.value !== "" && contentLetterSpacing.value !== null && contentLetterSpacing.value !== undefined) {
				contentTypographyCSS += `letter-spacing: ${contentLetterSpacing.value}${contentLetterSpacing.unit !== null ? contentLetterSpacing.unit : ''};`;
			}
        }
        
        // Name typography CSS
        let headingTypographyCSS = '';
        if (headingTypography) {
            if (headingTypography.fontFamily) {
                headingTypographyCSS += `font-family: ${headingTypography.fontFamily};`;
            }
            
            const headingFontSize = getVal(headingTypography.fontSize, activeDevice);
			if (headingFontSize && headingFontSize.value !== "" && headingFontSize.value !== null && headingFontSize.value !== undefined) {
				headingTypographyCSS += `font-size: ${headingFontSize.value}${headingFontSize.unit !== null ? headingFontSize.unit : ''};`;
			}
            
            if (headingTypography.fontWeight) {
                headingTypographyCSS += `font-weight: ${headingTypography.fontWeight};`;
            }
            
            if (headingTypography.fontStyle) {
                headingTypographyCSS += `font-style: ${headingTypography.fontStyle};`;
            }
            
            if (headingTypography.textTransform) {
                headingTypographyCSS += `text-transform: ${headingTypography.textTransform};`;
            }
            
            if (headingTypography.textDecoration) {
                headingTypographyCSS += `text-decoration: ${headingTypography.textDecoration};`;
            }
            
            const headingLineHeight = getVal(headingTypography.lineHeight, activeDevice);
			if (headingLineHeight && headingLineHeight.value !== "" && headingLineHeight.value !== null && headingLineHeight.value !== undefined) {
				headingTypographyCSS += `line-height: ${headingLineHeight.value}${headingLineHeight.unit !== null ? headingLineHeight.unit : ''};`;
			}
			
			const headingLetterSpacing = getVal(headingTypography.letterSpacing, activeDevice);
			if (headingLetterSpacing && headingLetterSpacing.value !== "" && headingLetterSpacing.value !== null && headingLetterSpacing.value !== undefined) {
				headingTypographyCSS += `letter-spacing: ${headingLetterSpacing.value}${headingLetterSpacing.unit !== null ? headingLetterSpacing.unit : ''};`;
			}
        }
        
        // Position typography CSS
        let textTypographyCSS = '';
        if (textTypography) {
            if (textTypography.fontFamily) {
                textTypographyCSS += `font-family: ${textTypography.fontFamily};`;
            }
            
            const textFontSize = getVal(textTypography.fontSize, activeDevice);
			if (textFontSize && textFontSize.value !== "" && textFontSize.value !== null && textFontSize.value !== undefined) {
				textTypographyCSS += `font-size: ${textFontSize.value}${textFontSize.unit !== null ? textFontSize.unit : ''};`;
			}
            
            if (textTypography.fontWeight) {
                textTypographyCSS += `font-weight: ${textTypography.fontWeight};`;
            }
            
            if (textTypography.fontStyle) {
                textTypographyCSS += `font-style: ${textTypography.fontStyle};`;
            }
            
            if (textTypography.textTransform) {
                textTypographyCSS += `text-transform: ${textTypography.textTransform};`;
            }
            
            if (textTypography.textDecoration) {
                textTypographyCSS += `text-decoration: ${textTypography.textDecoration};`;
            }
            
            const textLineHeight = getVal(textTypography.lineHeight, activeDevice);
			if (textLineHeight && textLineHeight.value !== "" && textLineHeight.value !== null && textLineHeight.value !== undefined) {
				textTypographyCSS += `line-height: ${textLineHeight.value}${textLineHeight.unit !== null ? textLineHeight.unit : ''};`;
			}
			
			const textLetterSpacing = getVal(textTypography.letterSpacing, activeDevice);
			if (textLetterSpacing && textLetterSpacing.value !== "" && textLetterSpacing.value !== null && textLetterSpacing.value !== undefined) {
				textTypographyCSS += `letter-spacing: ${textLetterSpacing.value}${textLetterSpacing.unit !== null ? textLetterSpacing.unit : ''};`;
			}
        }
        
        // Hover effects
        let hoverCSS = '';
        
        // Box shadow hover
        if (boxShadowHover && boxShadowHover.enable) {
            const insetHover = boxShadowHover.position === 'inset' ? 'inset ' : '';
            hoverCSS += `box-shadow: ${insetHover}${boxShadowHover.horizontal}px ${boxShadowHover.vertical}px ${boxShadowHover.blur}px ${boxShadowHover.spread}px ${boxShadowHover.color};`;
        }

        const columnsDevice = getVal(columns, activeDevice) || 2;
        const spacingDevice = getVal(itemSpacing, activeDevice) || 30;

        // Position styles
        let positionCSS = '';
        if (position && position !== 'default') {
            positionCSS += `position: ${position} !important;`;
            
            let horizontalValue = horizontalOffset?.[activeDevice]?.value;
            const horizontalUnit = horizontalOffset?.[activeDevice]?.unit || 'px';
            if (horizontalValue === '' || horizontalValue === undefined) {
                if (activeDevice === 'tablet') {
                    horizontalValue = horizontalOffset?.desktop?.value;
                } else if (activeDevice === 'mobile') {
                    horizontalValue = horizontalOffset?.tablet?.value !== '' && horizontalOffset?.tablet?.value !== undefined
                        ? horizontalOffset?.tablet?.value
                        : horizontalOffset?.desktop?.value;
                }
            }
            if (horizontalValue !== '' && horizontalValue !== undefined) {
                if (horizontalOrientation === 'left') {
                    positionCSS += `left: ${horizontalValue}${horizontalUnit};`;
                } else {
                    positionCSS += `right: ${horizontalValue}${horizontalUnit};`;
                }
            }
            
            let verticalValue = verticalOffset?.[activeDevice]?.value;
            const verticalUnit = verticalOffset?.[activeDevice]?.unit || 'px';
            if (verticalValue === '' || verticalValue === undefined) {
                if (activeDevice === 'tablet') {
                    verticalValue = verticalOffset?.desktop?.value;
                } else if (activeDevice === 'mobile') {
                    verticalValue = verticalOffset?.tablet?.value !== '' && verticalOffset?.tablet?.value !== undefined
                        ? verticalOffset?.tablet?.value
                        : verticalOffset?.desktop?.value;
                }
            }
            if (verticalValue !== '' && verticalValue !== undefined) {
                if (verticalOrientation === 'top') {
                    positionCSS += `top: ${verticalValue}${verticalUnit};`;
                } else {
                    positionCSS += `bottom: ${verticalValue}${verticalUnit};`;
                }
            }
        }

        if (zIndex !== '' && zIndex !== undefined && zIndex !== null) {
            positionCSS += `z-index: ${zIndex};`;
        }

		// Transform
		let transformCSS = '';
		const transformValue = getTransformCSS(transform, activeDevice);
		if (transformValue) {
			transformCSS += `transform: ${transformValue};`;
			transformCSS += `transform-origin: ${getTransformOrigin(transform, activeDevice)};`;
		}

		const transformHoverValue = getTransformCSS(transformHover, activeDevice);
		if (transformHoverValue && transformHover && transformHover.transitionDuration !== '' && transformHover.transitionDuration !== undefined && transformHover.transitionDuration !== null) {
			const duration = transformHover.transitionDuration;
			transformCSS += `transition: transform ${duration}ms ease;`;
		}

		let transformHoverCSS = '';
		if (transformHoverValue) {
			transformHoverCSS += `transform: ${transformHoverValue};`;
			transformHoverCSS += `transform-origin: ${getTransformOrigin(transformHover, activeDevice)};`;
		}
        
        // Set base styles for the block
        return `
            /* Testimonials Block - ${id} */
            .${id} {
                position: relative;
                width: 100%;
                ${positionCSS}
				${transformCSS}
            }

            .${id}:hover {
				${transformHoverCSS}
            }

			.${id} .digiblocks-testimonials-grid {
				display: grid;
				grid-template-columns: repeat(${columnsDevice}, 1fr);
				gap: ${spacingDevice}px;
			}
            
            .${id} .digiblocks-testimonial-content {
				display: flex;
				flex-direction: column;
				gap: 1rem;
                ${paddingCSS}
                ${marginCSS}
                ${borderCSS}
                ${boxShadowCSS}
                background-color: ${backgroundColor || 'transparent'};
                transition: all 0.3s ease;
                position: relative;
				text-align: ${align};
            }
            
            .${id} .digiblocks-testimonial-content:hover {
                ${backgroundHoverColor ? `background-color: ${backgroundHoverColor};` : ''}
                ${hoverCSS}
            }
            
            ${showQuoteIcon ? `
            .${id} .digiblocks-testimonial-quote-icon {
                position: absolute;
                top: 6px;
                left: 10px;
                color: ${quoteIconColor};
                opacity: 0.3;
                line-height: 1;
            }

            .${id} .digiblocks-testimonial-quote-icon svg {
                width: ${getVal(quoteIconSize, activeDevice)}px;
				height: ${getVal(quoteIconSize, activeDevice)}px;
            }
            ` : ''}
            
            .${id} .digiblocks-testimonial-text {
                ${contentTypographyCSS}
                color: ${contentColor};
                margin: 0;
				position: relative;
				z-index: 1;
            }
            
            .${id} .digiblocks-testimonial-author {
                display: flex;
                align-items: center;
                gap: 15px;
				justify-content: ${align === 'center' ? 'center' : 'flex-start'};
				${align === 'center' ? 'flex-direction: column;' : ''}
				${align === 'right' ? 'flex-direction: row-reverse;' : ''}
				position: relative;
				z-index: 1;
            }
            
            .${id} .digiblocks-testimonial-image {
                width: ${getVal(imageSize, activeDevice)}px;
				height: ${getVal(imageSize, activeDevice)}px;
                border-radius: 50%;
                object-fit: cover;
                background: ${quoteIconColor};
                flex-shrink: 0;
            }
            
            .${id} .digiblocks-testimonial-name {
                ${headingTypographyCSS}
                color: ${nameColor};
                margin: 0;
                transition: color 0.3s ease;
            }
            
            .${id} .digiblocks-testimonial-content:hover .digiblocks-testimonial-name {
                ${nameHoverColor ? `color: ${nameHoverColor};` : ''}
            }
            
            .${id} .digiblocks-testimonial-position {
                ${textTypographyCSS}
                color: ${positionColor};
                margin: 5px 0 0 0;
            }
            
            ${showRating ? `
            .${id} .digiblocks-testimonial-rating {
                display: flex;
				align-items: center;
				gap: 2px;
				justify-content: ${align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start'};
				position: relative;
				z-index: 1;
            }
            
            .${id} .digiblocks-rating-star {
                font-size: 16px;
            }
            ` : ''}
            
            /* Editor-specific styles */
            .${id} .digiblocks-testimonial-item-controls {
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

			.${id} .digiblocks-image-button {
				position: relative;
				height: auto;
				padding: 0;
			}

			.${id} .digiblocks-image-button span {
				position: absolute;
			}

			/* Visibility Controls */
			${visibility.desktop ? `
				@media (min-width: 992px) {
					.${id} {
						opacity: 0.5 !important;
					}
				}
			` : ''}

			${visibility.tablet ? `
				@media (min-width: 768px) and (max-width: 991px) {
					.${id} {
						opacity: 0.5 !important;
					}
				}
			` : ''}

			${visibility.mobile ? `
				@media (max-width: 767px) {
					.${id} {
						opacity: 0.5 !important;
					}
				}
			` : ''}
        `;
    };

    // Render tab content based on the active tab
    const renderTabContent = () => {
        switch (activeTab) {
            case 'options':
                return (
                    <>
                        <TabPanelBody
                            tab="options"
                            name="layouts"
                            title={__("Layout", "digiblocks")}
                            initialOpen={true}
                        >
							<ResponsiveControl
                                label={__("Columns", "digiblocks")}
                            >
                                <RangeControl
                                    value={columns[localActiveDevice]}
                                    onChange={(value) =>
                                        setAttributes({
                                            columns: {
                                                ...columns,
                                                [localActiveDevice]: value,
                                            },
                                        })
                                    }
                                    min={1}
                                    max={5}
                                    step={1}
                                    __next40pxDefaultSize={true}
                                    __nextHasNoMarginBottom={true}
                                />
                            </ResponsiveControl>
                            
                            <ResponsiveControl
                                label={__("Item Spacing", "digiblocks")}
                            >
                                <RangeControl
                                    value={itemSpacing[localActiveDevice]}
                                    onChange={(value) =>
                                        setAttributes({
                                            itemSpacing: {
                                                ...itemSpacing,
                                                [localActiveDevice]: value,
                                            },
                                        })
                                    }
                                    min={0}
                                    max={100}
                                    step={5}
                                    __next40pxDefaultSize={true}
                                    __nextHasNoMarginBottom={true}
                                />
                            </ResponsiveControl>

							<BaseControl
								label={__("Alignment", "digiblocks")}
								__nextHasNoMarginBottom={true}
							>
								<ToggleGroupControl
									value={align}
									onChange={(value) => setAttributes({ align: value })}
									isBlock
									__next40pxDefaultSize={true}
									__nextHasNoMarginBottom={true}
								>
									<ToggleGroupControlOption
										value="left"
										label={__("Left", "digiblocks")}
										aria-label={__("Left alignment", "digiblocks")}
									/>
									<ToggleGroupControlOption
										value="center"
										label={__("Center", "digiblocks")}
										aria-label={__("Center alignment", "digiblocks")}
									/>
									<ToggleGroupControlOption
										value="right"
										label={__("Right", "digiblocks")}
										aria-label={__("Right alignment", "digiblocks")}
									/>
								</ToggleGroupControl>
							</BaseControl>
                        </TabPanelBody>
                        
                        <TabPanelBody
                            tab="options"
                            name="testimonial-items"
                            title={__("Testimonials", "digiblocks")}
                            initialOpen={false}
                        >
                            <ToggleControl
                                label={__("Show Ratings", "digiblocks")}
                                checked={showRating}
                                onChange={() => setAttributes({ showRating: !showRating })}
                                __nextHasNoMarginBottom={true}
                            />
                            
                            <ToggleControl
                                label={__("Show Quote Icon", "digiblocks")}
                                checked={showQuoteIcon}
                                onChange={() => setAttributes({ showQuoteIcon: !showQuoteIcon })}
                                __nextHasNoMarginBottom={true}
                            />
                        </TabPanelBody>
                    </>
                );
            case 'style':
                return (
                    <>
                        <TabPanelBody
                            tab="style"
                            name="colors"
                            title={__("Colors", "digiblocks")}
                            initialOpen={true}
                        >
                            <TabPanel
                                className="digiblocks-control-tabs"
                                activeClass="active-tab"
                                tabs={stateTabList}
                            >
                                {(tab) => {
                                    if (tab.name === 'normal') {
                                        return (
                                            <PanelColorSettings
                                                title={__("Color Settings", "digiblocks")}
                                                initialOpen={true}
                                                enableAlpha={true}
                                                colorSettings={[
                                                    {
                                                        value: nameColor,
                                                        onChange: (value) =>
                                                            setAttributes({
                                                                nameColor: value,
                                                            }),
                                                        label: __("Name Color", "digiblocks"),
                                                    },
                                                    {
                                                        value: positionColor,
                                                        onChange: (value) =>
                                                            setAttributes({
                                                                positionColor: value,
                                                            }),
                                                        label: __("Position Color", "digiblocks"),
                                                    },
                                                    {
                                                        value: contentColor,
                                                        onChange: (value) =>
                                                            setAttributes({
                                                                contentColor: value,
                                                            }),
                                                        label: __("Content Color", "digiblocks"),
                                                    },
                                                    {
                                                        value: backgroundColor,
                                                        onChange: (value) =>
                                                            setAttributes({
                                                                backgroundColor: value,
                                                            }),
                                                        label: __("Background Color", "digiblocks"),
                                                    },
                                                    {
                                                        value: quoteIconColor,
                                                        onChange: (value) =>
                                                            setAttributes({
                                                                quoteIconColor: value,
                                                            }),
                                                        label: __("Quote Icon Color", "digiblocks"),
                                                    },
                                                    {
                                                        value: ratingColor,
                                                        onChange: (value) =>
                                                            setAttributes({
                                                                ratingColor: value,
                                                            }),
                                                        label: __("Rating Color", "digiblocks"),
                                                    },
                                                ]}
                                            />
                                        );
                                    } else if (tab.name === 'hover') {
                                        return (
                                            <PanelColorSettings
                                                title={__("Hover Color Settings", "digiblocks")}
                                                initialOpen={true}
                                                enableAlpha={true}
                                                colorSettings={[
                                                    {
                                                        value: nameHoverColor,
                                                        onChange: (value) =>
                                                            setAttributes({
                                                                nameHoverColor: value,
                                                            }),
                                                        label: __("Name Color", "digiblocks"),
                                                    },
                                                    {
                                                        value: backgroundHoverColor,
                                                        onChange: (value) =>
                                                            setAttributes({
                                                                backgroundHoverColor: value,
                                                            }),
                                                        label: __("Background Color", "digiblocks"),
                                                    },
                                                ]}
                                            />
                                        );
                                    }
                                    
                                    return null;
                                }}
                            </TabPanel>
                        </TabPanelBody>
                        
                        <TabPanelBody
                            tab="style"
                            name="typography"
                            title={__("Typography", "digiblocks")}
                            initialOpen={false}
                        >
                            <TypographyControl
                                label={__("Content Typography", "digiblocks")}
                                value={contentTypography}
                                onChange={(value) =>
                                    setAttributes({
                                        contentTypography: value,
                                    })
                                }
                            />
                            
                            <TypographyControl
                                label={__("Name Typography", "digiblocks")}
                                value={headingTypography}
                                onChange={(value) =>
                                    setAttributes({
                                        headingTypography: value,
                                    })
                                }
                            />
                            
                            <TypographyControl
                                label={__("Position Typography", "digiblocks")}
                                value={textTypography}
                                onChange={(value) =>
                                    setAttributes({
                                        textTypography: value,
                                    })
                                }
                            />
                        </TabPanelBody>
                        
                        <TabPanelBody
                            tab="style"
                            name="sizes"
                            title={__("Sizes & Spacing", "digiblocks")}
                            initialOpen={false}
                        >
                            <ResponsiveControl
                                label={__("Image Size", "digiblocks")}
                            >
                                <RangeControl
                                    value={imageSize[localActiveDevice]}
                                    onChange={(value) =>
                                        setAttributes({
                                            imageSize: {
                                                ...imageSize,
                                                [localActiveDevice]: value,
                                            },
                                        })
                                    }
                                    min={32}
                                    max={200}
                                    step={4}
                                    __next40pxDefaultSize={true}
                                    __nextHasNoMarginBottom={true}
                                />
                            </ResponsiveControl>
                            
                            <ResponsiveControl
                                label={__("Quote Icon Size", "digiblocks")}
                            >
                                <RangeControl
                                    value={quoteIconSize[localActiveDevice]}
                                    onChange={(value) =>
                                        setAttributes({
                                            quoteIconSize: {
                                                ...quoteIconSize,
                                                [localActiveDevice]: value,
                                            },
                                        })
                                    }
                                    min={20}
                                    max={200}
                                    step={5}
                                    __next40pxDefaultSize={true}
                                    __nextHasNoMarginBottom={true}
                                />
                            </ResponsiveControl>
                        </TabPanelBody>
                        
                        <TabPanelBody
                            tab="style"
                            name="borders"
                            title={__("Border & Radius", "digiblocks")}
                            initialOpen={false}
                        >
                            <SelectControl
                                label={__("Border Style", "digiblocks")}
                                value={borderStyle || 'default'}
                                options={borderStyleOptions}
                                onChange={(value) => {
                                    // Initialize border width and radius with defaults when a style is first selected
                                    if ((value !== 'default' && value !== 'none') && 
                                        (borderStyle === 'default' || borderStyle === 'none' || !borderStyle)) {
                                        // Set initial border width if not already set
                                        if (!borderWidth || Object.keys(borderWidth).length === 0) {
                                            setAttributes({
                                                borderWidth: {
                                                    desktop: { top: 1, right: 1, bottom: 1, left: 1, unit: 'px' },
                                                    tablet: { top: '', right: '', bottom: '', left: '', unit: 'px' },
                                                    mobile: { top: '', right: '', bottom: '', left: '', unit: 'px' }
                                                }
                                            });
                                        }
                                        
                                        // Set initial border radius if not already set
                                        if (!borderRadius || Object.keys(borderRadius).length === 0) {
                                            setAttributes({
                                                borderRadius: {
                                                    desktop: { top: 12, right: 12, bottom: 12, left: 12, unit: 'px' },
                                                    tablet: { top: '', right: '', bottom: '', left: '', unit: 'px' },
                                                    mobile: { top: '', right: '', bottom: '', left: '', unit: 'px' }
                                                }
                                            });
                                        }
                                    }
                                    
                                    setAttributes({
                                        borderStyle: value,
                                    });
                                }}
                                __next40pxDefaultSize={true}
                                __nextHasNoMarginBottom={true}
                            />
                            
                            {/* Show border width and border radius controls only if a border style is selected */}
                            {borderStyle && borderStyle !== 'default' && borderStyle !== 'none' && (
                                <>
                                    {/* Border Color */}
                                    <PanelColorSettings
                                        title={__("Border Color", "digiblocks")}
                                        enableAlpha={true}
                                        colorSettings={[
                                            {
                                                value: borderColor,
                                                onChange: (value) =>
                                                    setAttributes({
                                                        borderColor: value,
                                                    }),
                                                label: __("Border Color", "digiblocks"),
                                            },
                                        ]}
                                    />
                                    
                                    {/* Border Width */}
                                    <DimensionControl
                                        label={__("Border Width", "digiblocks")}
                                        value={borderWidth}
                                        onChange={(value) => setAttributes({ borderWidth: value })}
                                    />
                                    
                                    {/* Border Radius */}
                                    <DimensionControl
                                        label={__("Border Radius", "digiblocks")}
                                        value={borderRadius}
                                        onChange={(value) => setAttributes({ borderRadius: value })}
                                        units={[
                                            { label: 'px', value: 'px' },
                                            { label: '%', value: '%' }
                                        ]}
                                    />
                                </>
                            )}
                        </TabPanelBody>

                        <TabPanelBody
                            tab="style"
                            name="shadow"
                            title={__('Box Shadow', 'digiblocks')}
                            initialOpen={false}
                        >
                            <BoxShadowControl
                                normalValue={boxShadow}
                                hoverValue={boxShadowHover}
                                onNormalChange={(value) => setAttributes({ boxShadow: value })}
                                onHoverChange={(value) => setAttributes({ boxShadowHover: value })}
                            />
                        </TabPanelBody>
                    </>
                );
            case 'advanced':
                return (
                    <>
                        <TabPanelBody
                            tab="advanced"
                            name="spacing"
                            title={__('Spacing', 'digiblocks')}
                            initialOpen={true}
                        >
                            <DimensionControl
                                label={__("Padding", "digiblocks")}
                                value={padding}
                                onChange={(value) => setAttributes({ padding: value })}
                            />
							
                            <DimensionControl
                                label={__("Margin", "digiblocks")}
                                value={margin}
                                onChange={(value) => setAttributes({ margin: value })}
                            />
                        </TabPanelBody>

                        <TabPanelBody
                            tab="advanced"
                            name="position"
                            title={__("Position", "digiblocks")}
                            initialOpen={false}
                        >
                            <SelectControl
                                label={__("Position", "digiblocks")}
                                value={position}
                                options={[
                                    { label: __("Default", "digiblocks"), value: "default" },
                                    { label: __("Relative", "digiblocks"), value: "relative" },
                                    { label: __("Absolute", "digiblocks"), value: "absolute" },
                                    { label: __("Fixed", "digiblocks"), value: "fixed" },
                                ]}
                                onChange={(value) => setAttributes({ position: value })}
                                __nextHasNoMarginBottom={true}
                            />

                            {position !== 'default' && (
                                <>
                                    <ToggleGroupControl
                                        label={__("Horizontal Orientation", "digiblocks")}
                                        value={horizontalOrientation}
                                        isBlock
                                        onChange={(value) => setAttributes({ horizontalOrientation: value })}
                                        __nextHasNoMarginBottom={true}
                                    >
                                        <ToggleGroupControlOption
                                            value="left"
                                            label={__("Left", "digiblocks")}
                                        />
                                        <ToggleGroupControlOption
                                            value="right"
                                            label={__("Right", "digiblocks")}
                                        />
                                    </ToggleGroupControl>

                                    <ResponsiveRangeControl
                                        label={__("Offset", "digiblocks")}
                                        value={horizontalOffset}
                                        onChange={(value) => setAttributes({ horizontalOffset: value })}
                                        units={[
                                            { label: 'px', value: 'px' },
                                            { label: '%', value: '%' },
                                            { label: 'em', value: 'em' },
                                            { label: 'rem', value: 'rem' },
                                            { label: 'vw', value: 'vw' },
                                            { label: 'vh', value: 'vh' },
                                        ]}
                                        defaultUnit="px"
                                        min={0}
                                        max={getMaxValue(horizontalOffset?.[localActiveDevice]?.unit || 'px')}
                                        step={getStepValue(horizontalOffset?.[localActiveDevice]?.unit || 'px')}
                                    />

                                    <ToggleGroupControl
                                        label={__("Vertical Orientation", "digiblocks")}
                                        value={verticalOrientation}
                                        isBlock
                                        onChange={(value) => setAttributes({ verticalOrientation: value })}
                                        __nextHasNoMarginBottom={true}
                                    >
                                        <ToggleGroupControlOption
                                            value="top"
                                            label={__("Top", "digiblocks")}
                                        />
                                        <ToggleGroupControlOption
                                            value="bottom"
                                            label={__("Bottom", "digiblocks")}
                                        />
                                    </ToggleGroupControl>

                                    <ResponsiveRangeControl
                                        label={__("Offset", "digiblocks")}
                                        value={verticalOffset}
                                        onChange={(value) => setAttributes({ verticalOffset: value })}
                                        units={[
                                            { label: 'px', value: 'px' },
                                            { label: '%', value: '%' },
                                            { label: 'em', value: 'em' },
                                            { label: 'rem', value: 'rem' },
                                            { label: 'vw', value: 'vw' },
                                            { label: 'vh', value: 'vh' },
                                        ]}
                                        defaultUnit="px"
                                        min={0}
                                        max={getMaxValue(verticalOffset?.[localActiveDevice]?.unit || 'px')}
                                        step={getStepValue(verticalOffset?.[localActiveDevice]?.unit || 'px')}
                                    />
                                </>
                            )}

                            <RangeControl
                                label={__("Z-Index", "digiblocks")}
                                value={zIndex}
                                onChange={(value) => setAttributes({ zIndex: value })}
                                min={-999}
                                max={9999}
                                allowReset={true}
                                __nextHasNoMarginBottom={true}
                            />
                        </TabPanelBody>

						<TabPanelBody
                            tab="advanced"
                            name="transform"
                            title={__('Transform', 'digiblocks')}
                            initialOpen={false}
                        >
                            <TransformControl
                                normalValue={transform}
                                hoverValue={transformHover}
                                onNormalChange={(value) => setAttributes({ transform: value })}
                                onHoverChange={(value) => setAttributes({ transformHover: value })}
                            />
                        </TabPanelBody>

						<TabPanelBody
                            tab="advanced"
                            name="animation"
                            title={__('Animation', 'digiblocks')}
                            initialOpen={false}
                        >
                            <SelectControl
                                label={__("Animation Effect", "digiblocks")}
                                value={animation}
                                options={animationOptions}
                                onChange={(value) => setAttributes({ animation: value })}
                                __next40pxDefaultSize={true}
                                __nextHasNoMarginBottom={true}
                            />

							{animation && animation !== 'none' && (
								<>
									<SelectControl
										label={__("Animation Duration", "digiblocks")}
										value={animationDuration}
										options={[
											{ label: __("Slow", "digiblocks"), value: "slow" },
											{ label: __("Normal", "digiblocks"), value: "normal" },
											{ label: __("Fast", "digiblocks"), value: "fast" }
										]}
										onChange={(value) => setAttributes({ animationDuration: value })}
										__next40pxDefaultSize={true}
										__nextHasNoMarginBottom={true}
									/>
									
									<TextControl
										label={__("Animation Delay (ms)", "digiblocks")}
										value={animationDelay || 0}
										onChange={(value) => setAttributes({ animationDelay: parseInt(value) || 0 })}
										type="number"
										min={0}
										step={100}
										__next40pxDefaultSize={true}
										__nextHasNoMarginBottom={true}
									/>
								</>
							)}
                            
                            {/* Animation Preview Button */}
                            {animation && animation !== 'none' && (
                                <div style={{ marginTop: '10px' }}>
                                    <Button
                                        variant="secondary"
                                        isSecondary
                                        onClick={handlePreviewClick}
                                        style={{ width: '100%' }}
                                    >
                                        {__("Preview Animation", "digiblocks")}
                                    </Button>
                                </div>
                            )}
                        </TabPanelBody>
						
						<TabPanelBody
							tab="advanced"
							name="visibility"
							title={__('Visibility', 'digiblocks')}
							initialOpen={false}
						>
							<div className="components-base-control__help" style={{ 
								padding: '12px', 
								backgroundColor: '#f0f6fc', 
								border: '1px solid #c3ddfd', 
								borderRadius: '4px',
								marginBottom: '16px'
							}}>
								<strong>{__('Editor Note:', 'digiblocks')}</strong><br />
								{__('Hidden elements appear with reduced opacity in the editor for easy editing. Visibility changes only take effect on the frontend.', 'digiblocks')}
							</div>
							
							<ToggleControl
								label={__('Hide on Desktop', 'digiblocks')}
								checked={visibility.desktop}
								onChange={(value) => setAttributes({
									visibility: {
										...visibility,
										desktop: value
									}
								})}
								__nextHasNoMarginBottom={true}
							/>
							
							<ToggleControl
								label={__('Hide on Tablet', 'digiblocks')}
								checked={visibility.tablet}
								onChange={(value) => setAttributes({
									visibility: {
										...visibility,
										tablet: value
									}
								})}
								__nextHasNoMarginBottom={true}
							/>
							
							<ToggleControl
								label={__('Hide on Mobile', 'digiblocks')}
								checked={visibility.mobile}
								onChange={(value) => setAttributes({
									visibility: {
										...visibility,
										mobile: value
									}
								})}
								__nextHasNoMarginBottom={true}
							/>
						</TabPanelBody>
						
                        <TabPanelBody
                            tab="advanced"
                            name="additional"
                            title={__("Additional", "digiblocks")}
                            initialOpen={false}
                        >
                            {/* HTML Anchor field */}
                            <div className="components-base-control html-anchor-control">
                                <div className="components-base-control__field">
                                    <label className="components-base-control__label" htmlFor="html-anchor">
                                        {__("HTML anchor", "digiblocks")}
                                    </label>
                                    <input
                                        className="components-text-control__input"
                                        type="text"
                                        id="html-anchor"
                                        value={anchor || ""}
                                        onChange={(e) =>
                                            setAttributes({ anchor: e.target.value })
                                        }
                                        aria-describedby="html-anchor-help"
                                        autoCapitalize="none"
                                        autoComplete="off"
                                    />
                                </div>
                                <p id="html-anchor-help" className="components-base-control__help">
                                    {__("Enter a word or two — without spaces — to make a unique web address just for this block, called an \"anchor\". Then, you'll be able to link directly to this section of your page.", "digiblocks")}
                                    {' '}
                                    <a 
                                        className="components-external-link" 
                                        href="https://wordpress.org/documentation/article/page-jumps/" 
                                        target="_blank" 
                                        rel="external noreferrer noopener"
                                    >
                                        <span className="components-external-link__contents">
                                            {__("Learn more about anchors", "digiblocks")}
                                        </span>
                                        <span className="components-external-link__icon" aria-label="(opens in a new tab)">↗</span>
                                    </a>
                                </p>
                            </div>

                            {/* Additional CSS classes field */}
                            <div className="components-base-control">
                                <div className="components-base-control__field">
                                    <label className="components-base-control__label" htmlFor="additional-css-classes">
                                        {__("Additional CSS class(es)", "digiblocks")}
                                    </label>
                                    <input
                                        className="components-text-control__input"
                                        type="text"
                                        id="additional-css-classes"
                                        value={customClasses || ""}
                                        onChange={(e) =>
                                            setAttributes({ customClasses: e.target.value })
                                        }
                                        aria-describedby="additional-css-classes-help"
                                        autoComplete="off"
                                    />
                                </div>
                                <p id="additional-css-classes-help" className="components-base-control__help">
                                    {__("Separate multiple classes with spaces.", "digiblocks")}
                                </p>
                            </div>
                        </TabPanelBody>
                    </>
                );
            default:
                return null;
        }
    };

    // Render single testimonial
	const renderSingleTestimonial = (testimonial, index) => (
		<div
			key={testimonial.id}
			className="digiblocks-testimonial-item"
		>
			<div className="digiblocks-testimonial-content">
				{showQuoteIcon && <div className="digiblocks-testimonial-quote-icon"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="currentColor"><path d="m54.75 61.7309799v-2.3699951c0-21.9786606 16.2715454-39.8894348 37.5211639-42.4388428 2.7931672-.3351097 5.2288361 1.917471 5.2288361 4.7306748v.0000095c0 2.4273148-1.8343735 4.4202805-4.2426605 4.7236137-7.4862671.9429264-14.1913986 4.3405972-19.203804 9.2676563-1.7802734 1.7499619-.5009689 4.7270927 1.9953613 4.7170334.0236969-.0000954.0474014-.000145.0710983-.000145 12.2492294 0 21.9682159 10.0996895 21.3522568 22.4834023-.538559 10.8274422-9.4114075 19.7002907-20.2388535 20.2388496-12.3837051.6159593-22.4833984-9.1030272-22.4833984-21.3522567z"/><path d="m2.5000021 61.2574081.000001-1.8964233c0-21.9786606 16.2715454-39.8894348 37.5211601-42.4388428 2.7931755-.3351097 5.2288368 1.917471 5.2288368 4.7306748v.0003147c0 2.4272079-1.8342209 4.4199734-4.2423592 4.7236252-7.481739.9434032-14.1888084 4.3410473-19.1987572 9.2678051-1.779623 1.7500687-.500473 4.7271957 1.9954643 4.7165833.025219-.0001068.0504398-.0001602.0756588-.0001602 11.8699932 0 21.3699932 9.5 21.3699932 21.3699951 0 12.0883865-9.8361855 21.7125397-21.996748 21.3711853-11.6399678-.3267442-20.7532557-10.200203-20.7532498-21.8447572z"/></svg></div>}
				
				{showRating && (
					<div className="digiblocks-testimonial-rating">
						{generateStars(testimonial.rating)}
					</div>
				)}
				
				<RichText
					tagName="p"
					className="digiblocks-testimonial-text"
					value={testimonial.content}
					onChange={(value) => updateTestimonialContent(value, index)}
					placeholder={__('Enter testimonial content...', 'digiblocks')}
					allowedFormats={['core/bold', 'core/italic', 'core/link']}
				/>
				
				<div className="digiblocks-testimonial-author">
					<MediaUploadCheck>
						<MediaUpload
							onSelect={(media) => updateTestimonialImage(media, index)}
							allowedTypes={['image']}
							value={testimonial.imageId}
							render={({ open }) => (
								<Button 
									className={`digiblocks-image-button ${!testimonial.imageUrl ? 'empty' : ''}`} 
									onClick={open}
									icon={!testimonial.imageUrl ? 'format-image' : ''}
								>
									{testimonial.imageUrl ? (
										<img 
											src={testimonial.imageUrl} 
											alt={testimonial.name}
											className="digiblocks-testimonial-image"
										/>
									) : (
										<div 
											className="digiblocks-testimonial-image"
											style={{ background: quoteIconColor }}
										/>
									)}
								</Button>
							)}
						/>
					</MediaUploadCheck>
					
					<div className="digiblocks-testimonial-info">
						<RichText
							tagName="h3"
							className="digiblocks-testimonial-name"
							value={testimonial.name}
							onChange={(value) => updateTestimonialName(value, index)}
							placeholder={__('Testimonial Name', 'digiblocks')}
							allowedFormats={['core/bold', 'core/italic']}
						/>
						<RichText
							tagName="p"
							className="digiblocks-testimonial-position"
							value={testimonial.position + (testimonial.company ? `, ${testimonial.company}` : '')}
							onChange={(value) => {
								const parts = value.split(',');
								updateTestimonialPosition(parts[0].trim(), index);
								if (parts[1]) {
									updateTestimonialCompany(parts[1].trim(), index);
								}
							}}
							placeholder={__('Position, Company', 'digiblocks')}
							allowedFormats={['core/bold', 'core/italic']}
						/>
					</div>
				</div>
				
				{/* Item Controls */}
				<div className="digiblocks-testimonial-item-controls">
					<Tooltip text={__('Move Up', 'digiblocks')}>
						<Button
							className="digiblocks-testimonial-item-move-up"
							onClick={() => moveTestimonialUp(index)}
							icon={<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 512"><path d="M169.4 137.4c12.5-12.5 32.8-12.5 45.3 0l160 160c12.5 12.5 12.5 32.8 0 45.3s-32.8 12.5-45.3 0L192 205.3 54.6 342.6c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3l160-160z"/></svg>}
							disabled={index === 0}
							isSmall
						/>
					</Tooltip>
					<Tooltip text={__('Move Down', 'digiblocks')}>
						<Button
							className="digiblocks-testimonial-item-move-down"
							onClick={() => moveTestimonialDown(index)}
							icon={<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 512"><path d="M169.4 374.6c12.5 12.5 32.8 12.5 45.3 0l160-160c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192 306.7 54.6 169.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l160 160z"/></svg>}
							disabled={index === testimonials.length - 1}
							isSmall
						/>
					</Tooltip>
					<Tooltip text={__('Duplicate', 'digiblocks')}>
						<Button
							className="digiblocks-testimonial-item-duplicate"
							onClick={() => duplicateTestimonial(index)}
							icon={<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512"><path d="M192 0c-35.3 0-64 28.7-64 64l0 256c0 35.3 28.7 64 64 64l192 0c35.3 0 64-28.7 64-64l0-200.6c0-17.4-7.1-34.1-19.7-46.2L370.6 17.8C358.7 6.4 342.8 0 326.3 0L192 0zM64 128c-35.3 0-64 28.7-64 64L0 448c0 35.3 28.7 64 64 64l192 0c35.3 0 64-28.7 64-64l0-16-64 0 0 16-192 0 0-256 16 0 0-64-16 0z"/></svg>}
							isSmall
						/>
					</Tooltip>
					<Tooltip text={__('Remove', 'digiblocks')}>
						<Button
							className="digiblocks-testimonial-item-remove"
							onClick={() => removeTestimonial(index)}
							icon={<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512"><path d="M136.7 5.9L128 32 32 32C14.3 32 0 46.3 0 64S14.3 96 32 96l384 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-96 0-8.7-26.1C306.9-7.2 294.7-16 280.9-16L167.1-16c-13.8 0-26 8.8-30.4 21.9zM416 144L32 144 53.1 467.1C54.7 492.4 75.7 512 101 512L347 512c25.3 0 46.3-19.6 47.9-44.9L416 144z"/></svg>}
							isSmall
						/>
					</Tooltip>
				</div>
			</div>
		</div>
	);

    // Render testimonials
    const renderTestimonials = () => {
		if (!testimonials || testimonials.length === 0) {
			return (
				<div className="digiblocks-no-testimonials">
					<p>{__('No testimonials found. Please add some testimonials.', 'digiblocks')}</p>
				</div>
			);
		}
		
		return testimonials.map((testimonial, index) => renderSingleTestimonial(testimonial, index));
	};

    // Block props without any inline styles - we'll use the style tag for everything
    const blockProps = useBlockProps({
        className: `digiblocks-testimonials-block ${id} grid ${customClasses || ''}`,
        id: anchor || null, // Set the anchor as ID if provided
    });

    return (
        <>
            <InspectorControls>
                <CustomTabPanel
                    tabs={tabList}
                    activeTab={activeTab}
                    onSelect={setActiveTab}
                >
                    {renderTabContent()}
                </CustomTabPanel>
            </InspectorControls>

            {/* Use dangerouslySetInnerHTML for the style tag */}
            <style dangerouslySetInnerHTML={{ __html: generateCSS() }} />

            <div {...blockProps}>
				<div className="digiblocks-testimonials-grid">
					{renderTestimonials()}
				</div>
                
                <Button
                    variant="primary"
                    icon="plus"
                    onClick={addNewTestimonial}
                    style={{ width: '100%', marginTop: '40px', justifyContent: 'center' }}
                >
                    {__("Add Testimonial", "digiblocks")}
                </Button>
            </div>
        </>
    );
};

export default TestimonialsEdit;