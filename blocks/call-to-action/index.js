/**
 * WordPress dependencies
 */
const { __ } = wp.i18n;
const { registerBlockType } = wp.blocks;

import CallToActionEdit from './edit';
import CallToActionSave from './save';


/**
 * Register Call to Action block
 */
registerBlockType('digiblocks/call-to-action', {
    apiVersion: 3,
    title: digiBlocksData.blocks['call-to-action'].title,
    category: 'digiblocks',
    icon: {
        src: () => {
            const { viewbox, path } = digiBlocksData.blocks['call-to-action'].icon;
            return (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${viewbox}`} className="digiblocks-editor-icons">
                    <path d={path} />
                </svg>
            );
        }
    },
    description: digiBlocksData.blocks['call-to-action'].description,
    keywords: [__('cta', 'digiblocks'), __('call to action', 'digiblocks'), __('button', 'digiblocks'), __('conversion', 'digiblocks')],
    supports: {
        html: false,
        className: false,
        customClassName: false,
        anchor: false,
    },
    attributes: {
        id: {
            type: 'string',
			default: '',
        },
        anchor: {
            type: 'string',
            default: ''
        },
		visibility: {
			type: 'object',
			default: {
				desktop: false,
				tablet: false,
				mobile: false
			}
		},
        customClasses: {
            type: 'string',
            default: ''
        },
        style: {
            type: 'string',
            default: 'basic'
        },
		horizontalLayout: {
			type: 'boolean',
			default: false
		},
        title: {
            type: 'string',
            default: 'Ready to Get Started?'
        },
        content: {
            type: 'string',
            default: 'Join thousands of satisfied customers who have already taken the next step. Sign up today and experience the difference.'
        },
        headingTag: {
            type: 'string',
            default: 'h2'
        },
        titleColor: {
            type: 'string',
            default: ''
        },
        textColor: {
            type: 'string',
            default: '#666666'
        },
        buttonColor: {
            type: 'string',
            default: '#1e73be'
        },
        buttonTextColor: {
            type: 'string',
            default: '#ffffff'
        },
        backgroundColor: {
            type: 'string',
            default: '#f5f5f5'
        },
        backgroundType: {
            type: 'string',
            default: 'color'
        },
        backgroundImage: {
            type: 'object',
            default: null
        },
        backgroundOverlayColor: {
            type: 'string',
            default: 'rgba(0,0,0,0.5)'
        },
        backgroundOverlayOpacity: {
            type: 'number',
            default: 50
        },
        backgroundPosition: {
            type: 'string',
            default: 'center center'
        },
        backgroundSize: {
            type: 'string',
            default: 'cover'
        },
        backgroundRepeat: {
            type: 'string',
            default: 'no-repeat'
        },
        borderStyle: {
            type: 'string',
            default: 'none'
        },
		borderWidth: {
            type: 'object',
            default: {
                desktop: { top: '', right: '', bottom: '', left: '', unit: 'px' },
                tablet: { top: '', right: '', bottom: '', left: '', unit: 'px' },
                mobile: { top: '', right: '', bottom: '', left: '', unit: 'px' }
            }
        },
		borderRadius: {
            type: 'object',
            default: {
                desktop: { top: '', right: '', bottom: '', left: '', unit: 'px' },
                tablet: { top: '', right: '', bottom: '', left: '', unit: 'px' },
                mobile: { top: '', right: '', bottom: '', left: '', unit: 'px' }
            }
        },
        borderColor: {
            type: 'string',
            default: '#e0e0e0'
        },
		padding: {
            type: 'object',
            default: {
                desktop: { top: 40, right: 30, bottom: 40, left: 30, unit: 'px', isLinked: false, },
                tablet: { top: '', right: '', bottom: '', left: '', unit: 'px' },
                mobile: { top: '', right: '', bottom: '', left: '', unit: 'px' }
            }
        },
        margin: {
            type: 'object',
            default: {
                desktop: { top: '', right: '', bottom: '', left: '', unit: 'px' },
                tablet: { top: '', right: '', bottom: '', left: '', unit: 'px' },
                mobile: { top: '', right: '', bottom: '', left: '', unit: 'px' }
            }
        },
        align: {
            type: 'string',
            default: 'left'
        },
        titleTypography: {
            type: 'object'
        },
        contentTypography: {
            type: 'object'
        },
        buttonTypography: {
            type: 'object'
        },
        contentWidth: {
            type: 'number'
        },
        width: {
            type: 'string',
            default: '100%'
        },
        animation: {
            type: 'string',
            default: 'none'
        },
		animationDuration: {
			type: 'string',
			default: 'normal'
		},
		animationDelay: {
			type: 'number',
			default: ''
		},
        boxShadow: {
            type: 'object'
        },
        boxShadowHover: {
            type: 'object'
        },
		buttonBorderRadius: {
            type: 'object',
            default: {
                desktop: { top: 4, right: 4, bottom: 4, left: 4, unit: 'px' },
                tablet: { top: '', right: '', bottom: '', left: '', unit: 'px' },
                mobile: { top: '', right: '', bottom: '', left: '', unit: 'px' }
            }
        },
		buttonPadding: {
            type: 'object',
            default: {
                desktop: { top: 10, right: 20, bottom: 10, left: 20, unit: 'px', isLinked: false, },
                tablet: { top: '', right: '', bottom: '', left: '', unit: 'px' },
                mobile: { top: '', right: '', bottom: '', left: '', unit: 'px' }
            }
        },
        buttonsAlign: {
            type: 'string',
            default: 'left'
        },
        buttons: {
            type: 'array',
            default: []
        },
        titleHoverColor: {
            type: 'string',
            default: ''
        },
        textHoverColor: {
            type: 'string',
            default: ''
        },
        buttonHoverColor: {
            type: 'string',
            default: ''
        },
        buttonTextHoverColor: {
            type: 'string',
            default: ''
        },
        backgroundHoverColor: {
            type: 'string',
            default: ''
        },
        highlightText: {
            type: 'string',
            default: ''
        },
        highlightColor: {
            type: 'string',
            default: '#ffde59'
        },
        highlightType: {
            type: 'string',
            default: 'none'
        },
        verticalAlign: {
            type: 'string',
            default: 'center'
        },
        reverseColumnsMobile: {
            type: 'boolean',
            default: false
        },
        minHeight: {
            type: 'object'
        },
        gradientDirection: {
            type: 'number',
            default: 135
        },
        ribbonColor: {
            type: 'string',
            default: '#1e73be'  
        },
        ribbonTextColor: {
            type: 'string',
            default: '#ffffff'
        },
        ribbonPosition: {
            type: 'string',
            default: 'top-right'
        },
        ribbonText: {
            type: 'string',
            default: 'Special Offer'
        },
        position: {
            type: 'string',
            default: 'default',
        },
        horizontalOrientation: {
            type: 'string',
            default: 'left',
        },
        horizontalOffset: {
            type: 'object',
            default: {
                desktop: { value: 0, unit: 'px' },
                tablet: { value: '', unit: 'px' },
                mobile: { value: '', unit: 'px' },
            },
        },
        verticalOrientation: {
            type: 'string',
            default: 'top',
        },
        verticalOffset: {
            type: 'object',
            default: {
                desktop: { value: 0, unit: 'px' },
                tablet: { value: '', unit: 'px' },
                mobile: { value: '', unit: 'px' },
            },
        },
        zIndex: {
            type: 'number',
            default: '',
        },
		transform: {
            type: 'object',
            default: {
                rotate: { desktop: '', tablet: '', mobile: '' },
                rotate3d: false,
                rotateX: { desktop: '', tablet: '', mobile: '' },
                rotateY: { desktop: '', tablet: '', mobile: '' },
                perspective: { desktop: '', tablet: '', mobile: '' },
                offsetX: { desktop: { value: '', unit: 'px' }, tablet: { value: '', unit: 'px' }, mobile: { value: '', unit: 'px' } },
                offsetY: { desktop: { value: '', unit: 'px' }, tablet: { value: '', unit: 'px' }, mobile: { value: '', unit: 'px' } },
                keepProportions: true,
                scale: { desktop: '', tablet: '', mobile: '' },
                scaleX: { desktop: '', tablet: '', mobile: '' },
                scaleY: { desktop: '', tablet: '', mobile: '' },
                skewX: { desktop: '', tablet: '', mobile: '' },
                skewY: { desktop: '', tablet: '', mobile: '' },
                flipHorizontal: false,
                flipVertical: false,
                xAnchor: { desktop: 'center', tablet: '', mobile: '' },
                yAnchor: { desktop: 'center', tablet: '', mobile: '' },
                transitionDuration: ''
            }
        },
        transformHover: {
            type: 'object',
            default: {
                rotate: { desktop: '', tablet: '', mobile: '' },
                rotate3d: false,
                rotateX: { desktop: '', tablet: '', mobile: '' },
                rotateY: { desktop: '', tablet: '', mobile: '' },
                perspective: { desktop: '', tablet: '', mobile: '' },
                offsetX: { desktop: { value: '', unit: 'px' }, tablet: { value: '', unit: 'px' }, mobile: { value: '', unit: 'px' } },
                offsetY: { desktop: { value: '', unit: 'px' }, tablet: { value: '', unit: 'px' }, mobile: { value: '', unit: 'px' } },
                keepProportions: true,
                scale: { desktop: '', tablet: '', mobile: '' },
                scaleX: { desktop: '', tablet: '', mobile: '' },
                scaleY: { desktop: '', tablet: '', mobile: '' },
                skewX: { desktop: '', tablet: '', mobile: '' },
                skewY: { desktop: '', tablet: '', mobile: '' },
                flipHorizontal: false,
                flipVertical: false,
                xAnchor: { desktop: 'center', tablet: '', mobile: '' },
                yAnchor: { desktop: 'center', tablet: '', mobile: '' },
                transitionDuration: ''
            }
        },
    },
    example: {
        attributes: {
            style: 'basic',
            title: __('Ready to Get Started?', 'digiblocks'),
            content: __('Join us today and experience the difference.', 'digiblocks'),
            buttons: [
                {
                    id: 'button-1',
                    text: __('Sign Up Now', 'digiblocks'),
                    url: '#',
                    isPrimary: true
                }
            ],
            backgroundColor: '#f5f5f5',
        }
    },
    // The defaults above stay in English, because the saved pages rely on them. A new block starts with these texts.
    variations: [
        {
            name: 'default',
            isDefault: true,
            scope: ['inserter'],
            attributes: {
                title: __('Ready to Get Started?', 'digiblocks'),
                content: __('Join thousands of satisfied customers who have already taken the next step. Sign up today and experience the difference.', 'digiblocks'),
                ribbonText: __('Special Offer', 'digiblocks'),
            },
        },
    ],
    edit: CallToActionEdit,
    save: CallToActionSave,
});