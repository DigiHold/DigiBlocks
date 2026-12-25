/**
 * WordPress dependencies
 */
const { __ } = wp.i18n;
const { registerBlockType } = wp.blocks;

import FormsEdit from './edit';
import FormsSave from './save';


const fields = [
    {
        id: 'name',
        type: 'text',
        label: 'Name',
        placeholder: 'Enter your name',
        required: true,
        width: 100
    },
    {
        id: 'email',
        type: 'email',
        label: 'Email',
        placeholder: 'Enter your email',
        required: true,
        width: 100
    },
    {
        id: 'message',
        type: 'textarea',
        label: 'Message',
        placeholder: 'Enter your message',
        required: true,
        width: 100
    }
];

/**
 * Register Forms block
 */
registerBlockType('digiblocks/forms', {
    apiVersion: 3,
    title: digiBlocksData.blocks['forms'].title,
    category: 'digiblocks',
    icon: {
        src: () => {
            const { viewbox, path } = digiBlocksData.blocks['forms'].icon;
            return (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${viewbox}`} className="digiblocks-editor-icons">
                    <path d={path} />
                </svg>
            );
        }
    },
    description: digiBlocksData.blocks['forms'].description,
    keywords: [__('form', 'digiblocks'), __('contact', 'digiblocks'), __('input', 'digiblocks'), __('email', 'digiblocks'), __('field', 'digiblocks')],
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
			type: 'string'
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
			type: 'string'
		},
        formName: {
			type: 'string',
			default: 'Contact Form'
		},
        recipientEmail: {
			type: 'string',
			default: ''
		},
        emailSubject: {
			type: 'string',
			default: 'New form submission'
		},
        successMessage: {
			type: 'string',
			default: 'Thank you for your submission!'
		},
        errorMessage: {
			type: 'string',
			default: 'There was an error submitting the form. Please try again.'
		},
        enableRecaptcha: {
			type: 'boolean',
			default: false
		},
		useSiteLogo: {
			type: 'boolean',
			default: true
		},
		customLogo: {
			type: 'string',
			default: ''
		},
		emailHeader: {
			type: 'string',
			default: ''
		},
		emailFooter: {
			type: 'string',
			default: ''
		},
		businessName: {
			type: 'string',
			default: ''
		},
		businessAddress: {
			type: 'string',
			default: ''
		},
        submitButtonText: {
			type: 'string',
			default: 'Submit'
		},
        buttonAlign: {
			type: 'string',
			default: 'left'
		},
        backgroundColor: {
			type: 'string',
			default: '#ffffff'
		},
        textColor: {
			type: 'string',
			default: ''
		},
        labelColor: {
			type: 'string',
			default: ''
		},
        buttonBackgroundColor: { 
			type: 'string',
			default: '#4a6cf7'
		},
        buttonTextColor: {
			type: 'string',
			default: '#ffffff'
		},
        buttonBackgroundHoverColor: {
			type: 'string',
			default: '#3a5ce5'
		},
        buttonTextHoverColor: {
			type: 'string',
			default: '#ffffff'
		},
        borderStyle: {
			type: 'string',
			default: 'solid'
		},
        borderColor: {
			type: 'string',
			default: '#e0e0e0'
		},
        borderWidth: {
            type: 'object',
            default: {
                desktop: { top: 1, right: 1, bottom: 1, left: 1, unit: 'px' },
                tablet: { top: '', right: '', bottom: '', left: '', unit: 'px' },
                mobile: { top: '', right: '', bottom: '', left: '', unit: 'px' }
            }
        },
        borderRadius: {
            type: 'object',
            default: {
                desktop: { top: 8, right: 8, bottom: 8, left: 8, unit: 'px' },
                tablet: { top: '', right: '', bottom: '', left: '', unit: 'px' },
                mobile: { top: '', right: '', bottom: '', left: '', unit: 'px' }
            }
        },
        padding: {
            type: 'object',
            default: {
                desktop: { top: 30, right: 30, bottom: 30, left: 30, unit: 'px' },
                tablet: { top: '', right: '', bottom: '', left: '', unit: 'px' },
                mobile: { top: '', right: '', bottom: '', left: '', unit: 'px' }
            }
        },
        margin: {
            type: 'object',
            default: {
                desktop: { top: 0, right: 0, bottom: 30, left: 0, unit: 'px', isLinked: false, },
                tablet: { top: '', right: '', bottom: '', left: '', unit: 'px' },
                mobile: { top: '', right: '', bottom: '', left: '', unit: 'px' }
            }
        },
        typography: {
			type: 'object',
			default: {}
		},
        textTypography: {
			type: 'object',
			default: {}
		},
        buttonTypography: {
			type: 'object',
			default: {}
		},
        boxShadow: {
            type: 'object',
            default: {
                enable: false,
                color: 'rgba(0, 0, 0, 0.1)',
                horizontal: 0,
                vertical: 0,
                blur: 0,
                spread: 0,
                position: 'outset'
            }
        },
        boxShadowHover: {
            type: 'object',
            default: {
                enable: false,
                color: 'rgba(0, 0, 0, 0.2)',
                horizontal: 0,
                vertical: 0,
                blur: 0,
                spread: 0,
                position: 'outset'
            }
        },
        inputBorderStyle: {
			type: 'string',
			default: 'solid'
		},
        inputBorderColor: {
			type: 'string',
			default: '#e0e0e0'
		},
        inputBorderWidth: {
            type: 'object',
            default: {
                desktop: { top: 1, right: 1, bottom: 1, left: 1, unit: 'px' },
                tablet: { top: '', right: '', bottom: '', left: '', unit: 'px' },
                mobile: { top: '', right: '', bottom: '', left: '', unit: 'px' }
            }
        },
        inputBorderRadius: {
            type: 'object',
            default: {
                desktop: { top: 4, right: 4, bottom: 4, left: 4, unit: 'px' },
                tablet: { top: '', right: '', bottom: '', left: '', unit: 'px' },
                mobile: { top: '', right: '', bottom: '', left: '', unit: 'px' }
            }
        },
        inputPadding: {
            type: 'object',
            default: {
                desktop: { top: 12, right: 15, bottom: 12, left: 15, unit: 'px', isLinked: false, },
                tablet: { top: '', right: '', bottom: '', left: '', unit: 'px' },
                mobile: { top: '', right: '', bottom: '', left: '', unit: 'px' }
            }
        },
        inputBackgroundColor: {
			type: 'string',
			default: '#ffffff'
		},
        inputTextColor: {
			type: 'string',
			default: ''
		},
        inputFocusBorderColor: {
			type: 'string',
			default: '#4a6cf7'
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
        fieldGap: {
            type: 'object',
            default: {
                desktop: 20,
                tablet: '',
                mobile: ''
            }
        },
        labelMargin: {
            type: 'object',
            default: {
                desktop: 8,
                tablet: '',
                mobile: ''
            }
        },
        fields: {
            type: 'array',
            default: fields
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
			fields: [
				{
					id: 'name',
					type: 'text',
					label: __('Name', 'digiblocks'),
					placeholder: __('Enter your name', 'digiblocks'),
					required: true,
					width: 100
				},
				{
					id: 'email',
					type: 'email',
					label: __('Email', 'digiblocks'),
					placeholder: __('Enter your email', 'digiblocks'),
					required: true,
					width: 100
				},
				{
					id: 'message',
					type: 'textarea',
					label: __('Message', 'digiblocks'),
					placeholder: __('Enter your message', 'digiblocks'),
					required: true,
					width: 100
				}
			],
			formName: __('Contact Form', 'digiblocks'),
			backgroundColor: '#ffffff',
			textColor: '#333333',
			labelColor: '#333333',
			borderStyle: 'solid',
			borderColor: '#e0e0e0',
			buttonBackgroundColor: '#4a6cf7',
			buttonTextColor: '#ffffff',
			submitButtonText: __('Submit', 'digiblocks'),
			viewportWidth: 450
		}
	},
    // The defaults above stay in English, because the saved pages rely on them. A new block starts with these texts.
    variations: [
        {
            name: 'default',
            isDefault: true,
            scope: ['inserter'],
            attributes: {
                formName: __('Contact Form', 'digiblocks'),
                emailSubject: __('New form submission', 'digiblocks'),
                successMessage: __('Thank you for your submission!', 'digiblocks'),
                errorMessage: __('There was an error submitting the form. Please try again.', 'digiblocks'),
                submitButtonText: __('Submit', 'digiblocks'),
                fields: [
                    { ...fields[0], label: __('Name', 'digiblocks'), placeholder: __('Enter your name', 'digiblocks') },
                    { ...fields[1], label: __('Email', 'digiblocks'), placeholder: __('Enter your email', 'digiblocks') },
                    { ...fields[2], label: __('Message', 'digiblocks'), placeholder: __('Enter your message', 'digiblocks') },
                ],
            },
        },
    ],
    edit: FormsEdit,
    save: FormsSave
});