import React, { useEffect, useRef, useState } from 'react';
import bg from '../assets/Ownerbg.jpg';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './PropertyForm.css';

const FURNISHED_OPTIONS = [
    {
        value: 'Unfurnished',
        label: 'Unfurnished',
        description: 'Bare unit with essential fixtures only',
    },
    {
        value: 'Semi-Furnished',
        label: 'Semi-Furnished',
        description: 'Wardrobes, fans, lights & basic fittings',
    },
    {
        value: 'Fully Furnished',
        label: 'Fully Furnished',
        description: 'Move-in ready with furniture & appliances',
    },
];

const SECTIONS = [
    { id: 'section-personal', number: '01', label: 'Personal Details' },
    { id: 'section-property', number: '02', label: 'Property Details' },
    { id: 'section-coordinates', number: '03', label: 'Map Coordinates' },
    { id: 'section-rental', number: '04', label: 'Rental Costs & Details' },
    { id: 'section-photo', number: '05', label: '360° / VR Photo' },
];

const REQUIRED_TEXT_FIELDS = [
    'name',
    'contact',
    'title',
    'location',
    'pincode',
    'amenities',
    'description',
    'rent',
    'bhk',
];

const formatINR = (val) => {
    const num = Number(val);
    if (!val || Number.isNaN(num)) return null;
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(num);
};

const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

function FieldError({ id, message }) {
    return (
        <div
            id={id}
            className="field-error mt-1.5 items-start gap-1.5 text-sm font-medium text-red-700"
        >
            <svg
                className="mt-0.5 h-4 w-4 shrink-0"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
            >
                <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z"
                    clipRule="evenodd"
                />
            </svg>
            <span>{message}</span>
        </div>
    );
}

function SectionHeader({ number, title, subtitle, icon }) {
    return (
        <legend className="property-form-legend">
            <div className="flex items-start gap-4 border-b border-[#ece5d8] px-6 py-5 sm:px-8">
                <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e6f4f3] text-[#0f766e]"
                    aria-hidden="true"
                >
                    {icon}
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5">
                        <span className="inline-flex items-center rounded-full bg-[#f0eadc] px-2.5 py-0.5 text-xs font-semibold tracking-wide text-[#5c4a36]">
                            STEP {number}
                        </span>
                    </div>
                    <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-stone-900">
                        {title}
                    </h2>
                    <p className="mt-0.5 text-sm text-stone-600">{subtitle}</p>
                </div>
            </div>
        </legend>
    );
}

function PropertyForm() {
    const [selectedImage, setSelectedImage] = useState(null);
    const [imagePreviewUrl, setImagePreviewUrl] = useState('');
    const [isDragging, setIsDragging] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [imageError, setImageError] = useState('');
    const [activeSection, setActiveSection] = useState('section-personal');

    const formRef = useRef(null);
    const fileInputRef = useRef(null);
    const announcerRef = useRef(null);
    const announceTimerRef = useRef(null);
    const announcedFieldRef = useRef(null);
    const flaggedRef = useRef(new WeakSet());
    const announcedRef = useRef(new WeakSet());
    const dirtyMapRef = useRef(new WeakMap());

    const [property, setProperty] = useState({
        name: '',
        title: '',
        description: '',
        location: '',
        price: '',
        size: '',
        type: '',
        area: '',
        amenities: '',
        contact: '',
        pincode: '',
        rent: '',
        deposit: '',
        maintenance: '',
        bhk: '',
        propertyType: '',
        furnished: '',
        commuteTime: '',
        transportDistance: '',
        latitude: '',
        longitude: '',
    });

    const { token } = useAuth();
    const navigate = useNavigate();

    // Manage object URL for 360° image preview safely
    useEffect(() => {
        if (!selectedImage) {
            setImagePreviewUrl('');
            return undefined;
        }
        const url = URL.createObjectURL(selectedImage);
        setImagePreviewUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [selectedImage]);

    // Sync ARIA invalid state and polite live-region announcements with :user-invalid
    useEffect(() => {
        const form = formRef.current;
        if (!form) return undefined;

        const supportsUserInvalid =
            typeof CSS !== 'undefined' &&
            typeof CSS.supports === 'function' &&
            CSS.supports('selector(:user-invalid)');

        const linkError = (el, shown) => {
            const errorId = el.dataset?.error;
            if (!errorId) return;
            const ids = (el.getAttribute('aria-describedby') || '')
                .split(/\s+/)
                .filter((id) => id && id !== errorId);
            if (shown) ids.push(errorId);
            if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
            else el.removeAttribute('aria-describedby');
        };

        const announceError = (el) => {
            const errorEl = el.dataset?.error
                ? document.getElementById(el.dataset.error)
                : null;
            if (!errorEl || !announcerRef.current) return;
            const labelEl = el.labels?.[0];
            const labelPrefix = labelEl
                ? `${labelEl.textContent.replace(/\*/g, '').replace(/Optional/gi, '').trim()}: `
                : '';
            const message = errorEl.textContent.replace(/\s+/g, ' ').trim();
            clearTimeout(announceTimerRef.current);
            announcerRef.current.textContent = '';
            announcedFieldRef.current = el;
            announceTimerRef.current = setTimeout(() => {
                if (announcerRef.current) {
                    announcerRef.current.textContent = labelPrefix + message;
                }
            }, 400);
        };

        const syncAria = (el, announce = false) => {
            if (!el || !el.matches?.('input, select, textarea')) return;
            if (el.type === 'file') return;

            const isInvalid = supportsUserInvalid
                ? el.matches(':user-invalid')
                : el.classList.contains('user-invalid-fallback');

            if (isInvalid) {
                if (announce && !announcedRef.current.has(el)) {
                    announceError(el);
                    announcedRef.current.add(el);
                }
                el.setAttribute('aria-invalid', 'true');
                linkError(el, true);
                flaggedRef.current.add(el);
            } else if (
                flaggedRef.current.has(el) ||
                el.getAttribute('aria-invalid') !== 'true'
            ) {
                el.setAttribute('aria-invalid', 'false');
                linkError(el, false);
                flaggedRef.current.delete(el);
                announcedRef.current.delete(el);
                if (announcedFieldRef.current === el && announcerRef.current) {
                    clearTimeout(announceTimerRef.current);
                    announcerRef.current.textContent = '';
                }
            }
        };

        const updateFallbackState = (el) => {
            const valid = el.validity?.valid ?? true;
            el.classList.toggle('user-invalid-fallback', !valid);
            el.classList.toggle('user-valid-fallback', valid);
        };

        // Start every field at aria-invalid="false"
        form.querySelectorAll('input, select, textarea').forEach((el) => {
            if (el.type !== 'file') el.setAttribute('aria-invalid', 'false');
        });

        const handleBlur = (e) => {
            const el = e.target;
            if (!supportsUserInvalid && el.checkValidity && el.type !== 'file') {
                const state = dirtyMapRef.current.get(el) || {
                    hasInteracted: false,
                    hasBlurred: false,
                };
                state.hasBlurred = true;
                dirtyMapRef.current.set(el, state);
                if (state.hasInteracted) updateFallbackState(el);
            }
            syncAria(el, true);
        };

        const handleInput = (e) => {
            const el = e.target;
            if (!supportsUserInvalid && el.checkValidity && el.type !== 'file') {
                const state = dirtyMapRef.current.get(el) || {
                    hasInteracted: false,
                    hasBlurred: false,
                };
                state.hasInteracted = true;
                dirtyMapRef.current.set(el, state);
                if (state.hasBlurred) updateFallbackState(el);
            }
            if (el.hasAttribute?.('aria-invalid')) syncAria(el);
        };

        const handleChange = (e) => {
            const el = e.target;
            if (!supportsUserInvalid && el.checkValidity && el.type !== 'file') {
                const state = dirtyMapRef.current.get(el) || {
                    hasInteracted: false,
                    hasBlurred: false,
                };
                state.hasInteracted = true;
                dirtyMapRef.current.set(el, state);
                if (state.hasBlurred) updateFallbackState(el);
            }
            syncAria(el, true);
        };

        const handleInvalid = (e) => {
            const el = e.target;
            if (!supportsUserInvalid && el.type !== 'file') {
                dirtyMapRef.current.set(el, {
                    hasInteracted: true,
                    hasBlurred: true,
                });
                updateFallbackState(el);
            }
            announcedRef.current.add(el);
            syncAria(el);
        };

        form.addEventListener('blur', handleBlur, true);
        form.addEventListener('input', handleInput);
        form.addEventListener('change', handleChange, true);
        form.addEventListener('invalid', handleInvalid, true);

        return () => {
            clearTimeout(announceTimerRef.current);
            form.removeEventListener('blur', handleBlur, true);
            form.removeEventListener('input', handleInput);
            form.removeEventListener('change', handleChange, true);
            form.removeEventListener('invalid', handleInvalid, true);
        };
    }, []);

    // Track active section in the sidebar checklist as user scrolls
    useEffect(() => {
        if (typeof IntersectionObserver === 'undefined') return undefined;
        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
                if (visible[0]?.target?.id) {
                    setActiveSection(visible[0].target.id);
                }
            },
            { rootMargin: '-20% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
        );

        SECTIONS.forEach(({ id }) => {
            const node = document.getElementById(id);
            if (node) observer.observe(node);
        });

        return () => observer.disconnect();
    }, []);

    const handleFileSelect = (file) => {
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            setImageError('Please select a valid image file (JPG, PNG, or WebP).');
            toast.error('Please upload an image file for the 360°/VR photo.');
            return;
        }
        setImageError('');
        setSelectedImage(file);
    };

    const handleImageChange = (e) => {
        handleFileSelect(e.target.files?.[0]);
    };

    const handleRemoveImage = () => {
        setSelectedImage(null);
        setImageError('');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFileSelect(e.dataTransfer.files?.[0]);
    };

    const handleInput = (e) => {
        const { name, value } = e.target;
        setProperty((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Validate VR image manually so custom dropzone displays clear feedback
        if (!selectedImage) {
            setImageError('Please upload a 360°/VR photo of your property.');
            fileInputRef.current?.focus();
            document
                .getElementById('section-photo')
                ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            toast.error('Please add a 360°/VR photo before submitting.');
            return;
        }

        setIsSubmitting(true);
        try {
            const formData = new FormData();

            // Original Fields (preserving exact legacy fallback mapping without mutating state)
            formData.append('name', property.name);
            formData.append('title', property.title);
            formData.append('description', property.description);
            formData.append('location', property.location);
            formData.append('price', property.rent);
            formData.append('size', property.bhk);
            formData.append('type', 'Rent');
            formData.append('area', property.bhk);
            formData.append('amenities', property.amenities);
            formData.append('contact', property.contact);
            formData.append('pincode', property.pincode);

            // New PRD Fields
            formData.append('rent', property.rent);
            formData.append('deposit', property.deposit);
            formData.append('maintenance', property.maintenance);
            formData.append('bhk', property.bhk);
            formData.append('propertyType', property.propertyType);
            formData.append('furnished', property.furnished);
            formData.append('commuteTime', property.commuteTime);
            formData.append('transportDistance', property.transportDistance);

            // Map Coordinates
            formData.append('latitude', property.latitude);
            formData.append('longitude', property.longitude);

            formData.append('VRImage', selectedImage);

            const response = await fetch(
                `https://jadoo-ar-vr-real-estate-platform.onrender.com/api/v1/property/addProperty` ||
                    `http://localhost:8000/api/v1/property/addProperty`,
                {
                    method: 'POST',
                    crossDomain: true,
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    body: formData,
                }
            );

            if (response.ok) {
                const res = await response.json();
                toast.success(res.message);
                navigate('/');
            } else {
                const errorResponse = await response.json();
                toast.error(errorResponse.message);
            }
        } catch (error) {
            console.log(error);
            toast.error('Unable to submit property right now. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Derived live completion & cost summary for UI polish (no extra data collected)
    const completedRequiredCount =
        REQUIRED_TEXT_FIELDS.filter((key) => String(property[key] || '').trim().length > 0)
            .length + (selectedImage ? 1 : 0);
    const totalRequiredCount = REQUIRED_TEXT_FIELDS.length + 1;
    const progressPercent = Math.round(
        (completedRequiredCount / totalRequiredCount) * 100
    );

    const rentNum = Number(property.rent) || 0;
    const maintenanceNum = Number(property.maintenance) || 0;
    const monthlyTotal = rentNum + maintenanceNum;
    const hasRentData = rentNum > 0 || maintenanceNum > 0;

    const sectionComplete = {
        'section-personal': Boolean(property.name.trim() && property.contact.trim()),
        'section-property': Boolean(
            property.title.trim() &&
                property.location.trim() &&
                property.pincode.trim() &&
                property.amenities.trim() &&
                property.description.trim()
        ),
        'section-coordinates': Boolean(
            property.latitude.trim() && property.longitude.trim()
        ),
        'section-rental': Boolean(property.rent && property.bhk.trim()),
        'section-photo': Boolean(selectedImage),
    };

    const inputBaseClass =
        'property-form-control w-full min-h-[48px] rounded-xl border border-stone-300 bg-white px-4 py-3 text-base text-stone-900 placeholder:text-stone-400 transition-colors hover:border-stone-400 focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-2 focus-visible:ring-[#3aa39f]/40';

    const labelClass = 'block text-sm font-semibold text-stone-800';
    const hintClass = 'mt-0.5 block text-xs text-stone-500';

    return (
        <div className="min-h-screen bg-[#f6f1e7] font-playfair text-stone-900">
            {/* Hero Banner */}
            <header className="relative mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
                <div className="relative overflow-hidden rounded-3xl shadow-xl">
                    <img
                        src={bg}
                        alt="Modern furnished residential property interior"
                        className="h-64 w-full object-cover object-center sm:h-80"
                    />
                    <div
                        className="absolute inset-0 bg-gradient-to-r from-stone-950/85 via-stone-900/65 to-stone-900/25"
                        aria-hidden="true"
                    />
                    <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-10 lg:p-12">
                        <span className="mb-3 inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-xs font-medium tracking-wide text-white backdrop-blur-sm">
                            <span
                                className="h-2 w-2 rounded-full bg-[#5eead4]"
                                aria-hidden="true"
                            />
                            Owner Listing Portal
                        </span>
                        <h1
                            id="property-form-heading"
                            className="max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl"
                        >
                            List Your Property
                        </h1>
                        <p className="mt-3 max-w-xl text-sm leading-relaxed text-stone-200 sm:text-base">
                            Share accurate property details, transparent rental costs, and a
                            360°/VR photo so tenants can explore your space confidently.
                        </p>
                    </div>
                </div>
            </header>

            {/* Main Form + Sticky Overview */}
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
                {/* Single polite live region for validation error announcements */}
                <div
                    ref={announcerRef}
                    aria-live="polite"
                    className="pf-visually-hidden"
                />

                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
                    {/* Form Column */}
                    <form
                        ref={formRef}
                        onSubmit={handleSubmit}
                        aria-labelledby="property-form-heading"
                        className="space-y-6 lg:col-span-8"
                    >
                        {/* Step 01: Personal Details */}
                        <fieldset
                            id="section-personal"
                            className="property-form-card overflow-hidden rounded-2xl bg-white shadow-sm"
                        >
                            <SectionHeader
                                number="01"
                                title="Personal Details"
                                subtitle="Provide your contact information so interested tenants can reach you."
                                icon={
                                    <svg
                                        className="h-5 w-5"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                                        />
                                    </svg>
                                }
                            />
                            <div className="property-form-body grid grid-cols-1 gap-6 p-6 sm:grid-cols-2 sm:p-8">
                                <div className="property-form-field">
                                    <label htmlFor="pf-name" className={labelClass}>
                                        Name{' '}
                                        <span
                                            className="text-red-600"
                                            aria-hidden="true"
                                        >
                                            *
                                        </span>
                                    </label>
                                    <span id="pf-name-hint" className={hintClass}>
                                        Full name of the owner or manager
                                    </span>
                                    <input
                                        id="pf-name"
                                        type="text"
                                        name="name"
                                        value={property.name}
                                        onChange={handleInput}
                                        placeholder="Name"
                                        autoComplete="name"
                                        enterKeyHint="next"
                                        required
                                        aria-describedby="pf-name-hint"
                                        data-error="pf-name-error"
                                        className={`${inputBaseClass} mt-2`}
                                    />
                                    <FieldError
                                        id="pf-name-error"
                                        message="Please enter the owner or contact person's name."
                                    />
                                </div>

                                <div className="property-form-field">
                                    <label htmlFor="pf-contact" className={labelClass}>
                                        Contact{' '}
                                        <span
                                            className="text-red-600"
                                            aria-hidden="true"
                                        >
                                            *
                                        </span>
                                    </label>
                                    <span id="pf-contact-hint" className={hintClass}>
                                        Phone number for tenant inquiries
                                    </span>
                                    <input
                                        id="pf-contact"
                                        type="tel"
                                        name="contact"
                                        value={property.contact}
                                        onChange={handleInput}
                                        placeholder="Contact Number/Phone Number"
                                        autoComplete="tel"
                                        inputMode="tel"
                                        enterKeyHint="next"
                                        required
                                        aria-describedby="pf-contact-hint"
                                        data-error="pf-contact-error"
                                        className={`${inputBaseClass} mt-2`}
                                    />
                                    <FieldError
                                        id="pf-contact-error"
                                        message="Please enter a valid contact phone number."
                                    />
                                </div>
                            </div>
                        </fieldset>

                        {/* Step 02: Property Details */}
                        <fieldset
                            id="section-property"
                            className="property-form-card overflow-hidden rounded-2xl bg-white shadow-sm"
                        >
                            <SectionHeader
                                number="02"
                                title="Property Details"
                                subtitle="Help tenants understand what makes your property stand out."
                                icon={
                                    <svg
                                        className="h-5 w-5"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M2.25 12l8.954-8.955a1.126 1.126 0 011.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"
                                        />
                                    </svg>
                                }
                            />
                            <div className="property-form-body grid grid-cols-1 gap-6 p-6 sm:grid-cols-6 sm:p-8">
                                <div className="property-form-field sm:col-span-6">
                                    <label htmlFor="pf-title" className={labelClass}>
                                        Title{' '}
                                        <span
                                            className="text-red-600"
                                            aria-hidden="true"
                                        >
                                            *
                                        </span>
                                    </label>
                                    <span id="pf-title-hint" className={hintClass}>
                                        A concise, descriptive headline for your listing
                                    </span>
                                    <input
                                        id="pf-title"
                                        type="text"
                                        name="title"
                                        value={property.title}
                                        onChange={handleInput}
                                        placeholder="Title"
                                        enterKeyHint="next"
                                        required
                                        aria-describedby="pf-title-hint"
                                        data-error="pf-title-error"
                                        className={`${inputBaseClass} mt-2`}
                                    />
                                    <FieldError
                                        id="pf-title-error"
                                        message="Please add a title for your property listing."
                                    />
                                </div>

                                <div className="property-form-field sm:col-span-4">
                                    <label htmlFor="pf-location" className={labelClass}>
                                        Location{' '}
                                        <span
                                            className="text-red-600"
                                            aria-hidden="true"
                                        >
                                            *
                                        </span>
                                    </label>
                                    <span id="pf-location-hint" className={hintClass}>
                                        Street address, locality, and city
                                    </span>
                                    <textarea
                                        id="pf-location"
                                        name="location"
                                        rows={2}
                                        value={property.location}
                                        onChange={handleInput}
                                        placeholder="Location/Address"
                                        autoComplete="street-address"
                                        required
                                        aria-describedby="pf-location-hint"
                                        data-error="pf-location-error"
                                        className={`${inputBaseClass} mt-2 resize-y`}
                                    />
                                    <FieldError
                                        id="pf-location-error"
                                        message="Please enter the property address or location."
                                    />
                                </div>

                                <div className="property-form-field sm:col-span-2">
                                    <label htmlFor="pf-pincode" className={labelClass}>
                                        Pincode{' '}
                                        <span
                                            className="text-red-600"
                                            aria-hidden="true"
                                        >
                                            *
                                        </span>
                                    </label>
                                    <span id="pf-pincode-hint" className={hintClass}>
                                        6-digit postal code
                                    </span>
                                    <input
                                        id="pf-pincode"
                                        type="text"
                                        name="pincode"
                                        value={property.pincode}
                                        onChange={handleInput}
                                        placeholder="Pincode"
                                        autoComplete="postal-code"
                                        inputMode="numeric"
                                        enterKeyHint="next"
                                        required
                                        aria-describedby="pf-pincode-hint"
                                        data-error="pf-pincode-error"
                                        className={`${inputBaseClass} mt-2`}
                                    />
                                    <FieldError
                                        id="pf-pincode-error"
                                        message="Please enter the area pincode."
                                    />
                                </div>

                                <div className="property-form-field sm:col-span-6">
                                    <label htmlFor="pf-amenities" className={labelClass}>
                                        Amenities{' '}
                                        <span
                                            className="text-red-600"
                                            aria-hidden="true"
                                        >
                                            *
                                        </span>
                                    </label>
                                    <span id="pf-amenities-hint" className={hintClass}>
                                        Separate items with commas (e.g. Wi-Fi, Parking,
                                        Power Backup, Security)
                                    </span>
                                    <input
                                        id="pf-amenities"
                                        type="text"
                                        name="amenities"
                                        value={property.amenities}
                                        onChange={handleInput}
                                        placeholder="Amenities"
                                        enterKeyHint="next"
                                        required
                                        aria-describedby="pf-amenities-hint"
                                        data-error="pf-amenities-error"
                                        className={`${inputBaseClass} mt-2`}
                                    />
                                    <FieldError
                                        id="pf-amenities-error"
                                        message="Please list the available amenities."
                                    />
                                </div>

                                <div className="property-form-field sm:col-span-6">
                                    <label
                                        htmlFor="pf-description"
                                        className={labelClass}
                                    >
                                        Description{' '}
                                        <span
                                            className="text-red-600"
                                            aria-hidden="true"
                                        >
                                            *
                                        </span>
                                    </label>
                                    <span
                                        id="pf-description-hint"
                                        className={hintClass}
                                    >
                                        Highlight rooms, natural light, neighborhood
                                        convenience, and house rules
                                    </span>
                                    <textarea
                                        id="pf-description"
                                        name="description"
                                        rows={4}
                                        value={property.description}
                                        onChange={handleInput}
                                        placeholder="Description"
                                        required
                                        aria-describedby="pf-description-hint"
                                        data-error="pf-description-error"
                                        className={`${inputBaseClass} mt-2 resize-y leading-relaxed`}
                                    />
                                    <FieldError
                                        id="pf-description-error"
                                        message="Please provide a brief description of the property."
                                    />
                                </div>
                            </div>
                        </fieldset>

                        {/* Step 03: Map Coordinates */}
                        <fieldset
                            id="section-coordinates"
                            className="property-form-card overflow-hidden rounded-2xl bg-white shadow-sm"
                        >
                            <SectionHeader
                                number="03"
                                title="Map Coordinates"
                                subtitle="Add exact coordinates so your property pins accurately on the map."
                                icon={
                                    <svg
                                        className="h-5 w-5"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
                                        />
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
                                        />
                                    </svg>
                                }
                            />
                            <div className="property-form-body p-6 sm:p-8">
                                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                                    <div className="property-form-field">
                                        <label
                                            htmlFor="pf-latitude"
                                            className={labelClass}
                                        >
                                            Latitude{' '}
                                            <span className="ml-1 text-xs font-normal text-stone-500">
                                                Optional
                                            </span>
                                        </label>
                                        <span
                                            id="pf-latitude-hint"
                                            className={hintClass}
                                        >
                                            Decimal degrees (e.g. 26.2183)
                                        </span>
                                        <input
                                            id="pf-latitude"
                                            type="text"
                                            name="latitude"
                                            value={property.latitude}
                                            onChange={handleInput}
                                            placeholder="e.g. 26.2183"
                                            inputMode="decimal"
                                            autoCorrect="off"
                                            autoCapitalize="none"
                                            spellCheck={false}
                                            enterKeyHint="next"
                                            data-optional="true"
                                            aria-describedby="pf-latitude-hint"
                                            className={`${inputBaseClass} mt-2 font-mono`}
                                        />
                                    </div>

                                    <div className="property-form-field">
                                        <label
                                            htmlFor="pf-longitude"
                                            className={labelClass}
                                        >
                                            Longitude{' '}
                                            <span className="ml-1 text-xs font-normal text-stone-500">
                                                Optional
                                            </span>
                                        </label>
                                        <span
                                            id="pf-longitude-hint"
                                            className={hintClass}
                                        >
                                            Decimal degrees (e.g. 78.1828)
                                        </span>
                                        <input
                                            id="pf-longitude"
                                            type="text"
                                            name="longitude"
                                            value={property.longitude}
                                            onChange={handleInput}
                                            placeholder="e.g. 78.1828"
                                            inputMode="decimal"
                                            autoCorrect="off"
                                            autoCapitalize="none"
                                            spellCheck={false}
                                            enterKeyHint="next"
                                            data-optional="true"
                                            aria-describedby="pf-longitude-hint"
                                            className={`${inputBaseClass} mt-2 font-mono`}
                                        />
                                    </div>
                                </div>
                                <p className="mt-4 flex items-center gap-2 rounded-xl bg-[#faf7f2] px-4 py-2.5 text-xs text-stone-600">
                                    <svg
                                        className="h-4 w-4 shrink-0 text-[#0f766e]"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                        aria-hidden="true"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"
                                        />
                                    </svg>
                                    Tip: Right-click your building on Google Maps and click
                                    the coordinates at the top to copy latitude and longitude.
                                </p>
                            </div>
                        </fieldset>

                        {/* Step 04: Rental Costs & Details */}
                        <fieldset
                            id="section-rental"
                            className="property-form-card overflow-hidden rounded-2xl bg-white shadow-sm"
                        >
                            <SectionHeader
                                number="04"
                                title="Rental Costs & Details"
                                subtitle="Be transparent about pricing, configuration, and commute expectations."
                                icon={
                                    <svg
                                        className="h-5 w-5"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M15 8.25H9m6 3H9m3 6l-3-3h1.5a3 3 0 100-6M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                        />
                                    </svg>
                                }
                            />
                            <div className="property-form-body space-y-6 p-6 sm:p-8">
                                <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                                    <div className="property-form-field">
                                        <label htmlFor="pf-rent" className={labelClass}>
                                            Base Rent (₹){' '}
                                            <span
                                                className="text-red-600"
                                                aria-hidden="true"
                                            >
                                                *
                                            </span>
                                        </label>
                                        <span id="pf-rent-hint" className={hintClass}>
                                            Monthly rent amount
                                        </span>
                                        <div className="relative mt-2">
                                            <span
                                                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-stone-500"
                                                aria-hidden="true"
                                            >
                                                ₹
                                            </span>
                                            <input
                                                id="pf-rent"
                                                type="number"
                                                name="rent"
                                                min="0"
                                                value={property.rent}
                                                onChange={handleInput}
                                                placeholder="Monthly Rent"
                                                inputMode="numeric"
                                                enterKeyHint="next"
                                                required
                                                aria-describedby="pf-rent-hint"
                                                data-error="pf-rent-error"
                                                className={`${inputBaseClass} pl-8`}
                                            />
                                        </div>
                                        <FieldError
                                            id="pf-rent-error"
                                            message="Please enter a valid monthly rent."
                                        />
                                    </div>

                                    <div className="property-form-field">
                                        <label
                                            htmlFor="pf-maintenance"
                                            className={labelClass}
                                        >
                                            Maintenance (₹){' '}
                                            <span className="ml-1 text-xs font-normal text-stone-500">
                                                Optional
                                            </span>
                                        </label>
                                        <span
                                            id="pf-maintenance-hint"
                                            className={hintClass}
                                        >
                                            Monthly upkeep charges
                                        </span>
                                        <div className="relative mt-2">
                                            <span
                                                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-stone-500"
                                                aria-hidden="true"
                                            >
                                                ₹
                                            </span>
                                            <input
                                                id="pf-maintenance"
                                                type="number"
                                                name="maintenance"
                                                min="0"
                                                value={property.maintenance}
                                                onChange={handleInput}
                                                placeholder="Maintenance Cost"
                                                inputMode="numeric"
                                                enterKeyHint="next"
                                                data-optional="true"
                                                aria-describedby="pf-maintenance-hint"
                                                className={`${inputBaseClass} pl-8`}
                                            />
                                        </div>
                                    </div>

                                    <div className="property-form-field">
                                        <label
                                            htmlFor="pf-deposit"
                                            className={labelClass}
                                        >
                                            Deposit (₹){' '}
                                            <span className="ml-1 text-xs font-normal text-stone-500">
                                                Optional
                                            </span>
                                        </label>
                                        <span
                                            id="pf-deposit-hint"
                                            className={hintClass}
                                        >
                                            Refundable security deposit
                                        </span>
                                        <div className="relative mt-2">
                                            <span
                                                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-stone-500"
                                                aria-hidden="true"
                                            >
                                                ₹
                                            </span>
                                            <input
                                                id="pf-deposit"
                                                type="number"
                                                name="deposit"
                                                min="0"
                                                value={property.deposit}
                                                onChange={handleInput}
                                                placeholder="Security Deposit"
                                                inputMode="numeric"
                                                enterKeyHint="next"
                                                data-optional="true"
                                                aria-describedby="pf-deposit-hint"
                                                className={`${inputBaseClass} pl-8`}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {hasRentData && (
                                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#cde8e6] bg-[#f0faf9] px-4 py-3 text-sm">
                                        <span className="font-medium text-stone-700">
                                            Estimated Monthly Total (Rent + Maintenance)
                                        </span>
                                        <span className="text-lg font-bold text-[#0f766e]">
                                            {formatINR(monthlyTotal)}
                                            <span className="text-xs font-normal text-stone-500">
                                                {' '}
                                                / mo
                                            </span>
                                        </span>
                                    </div>
                                )}

                                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                                    <div className="property-form-field">
                                        <label htmlFor="pf-bhk" className={labelClass}>
                                            BHK{' '}
                                            <span
                                                className="text-red-600"
                                                aria-hidden="true"
                                            >
                                                *
                                            </span>
                                        </label>
                                        <span id="pf-bhk-hint" className={hintClass}>
                                            Bedroom configuration (e.g. 1 BHK, 2 BHK)
                                        </span>
                                        <input
                                            id="pf-bhk"
                                            type="text"
                                            name="bhk"
                                            value={property.bhk}
                                            onChange={handleInput}
                                            placeholder="e.g. 2 BHK"
                                            enterKeyHint="next"
                                            required
                                            aria-describedby="pf-bhk-hint"
                                            data-error="pf-bhk-error"
                                            className={`${inputBaseClass} mt-2`}
                                        />
                                        <FieldError
                                            id="pf-bhk-error"
                                            message="Please specify the BHK configuration (e.g. 2 BHK)."
                                        />
                                    </div>

                                    <div className="property-form-field">
                                        <label
                                            htmlFor="pf-commuteTime"
                                            className={labelClass}
                                        >
                                            Commute Time (mins){' '}
                                            <span className="ml-1 text-xs font-normal text-stone-500">
                                                Optional
                                            </span>
                                        </label>
                                        <span
                                            id="pf-commuteTime-hint"
                                            className={hintClass}
                                        >
                                            Estimated travel time to nearby hub
                                        </span>
                                        <div className="relative mt-2">
                                            <input
                                                id="pf-commuteTime"
                                                type="number"
                                                name="commuteTime"
                                                min="0"
                                                value={property.commuteTime}
                                                onChange={handleInput}
                                                placeholder="e.g. 30"
                                                inputMode="numeric"
                                                enterKeyHint="next"
                                                data-optional="true"
                                                aria-describedby="pf-commuteTime-hint"
                                                className={`${inputBaseClass} pr-14`}
                                            />
                                            <span
                                                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold uppercase tracking-wide text-stone-500"
                                                aria-hidden="true"
                                            >
                                                mins
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Furnished Status — accessible radio cards matching backend enum */}
                                <fieldset className="min-w-0">
                                    <legend className={labelClass}>
                                        Furnished Status{' '}
                                        <span className="ml-1 text-xs font-normal text-stone-500">
                                            Optional
                                        </span>
                                    </legend>
                                    <span className={hintClass}>
                                        Select the option that best describes the property
                                    </span>
                                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        {FURNISHED_OPTIONS.map((option) => {
                                            const isSelected =
                                                property.furnished === option.value;
                                            return (
                                                <label
                                                    key={option.value}
                                                    className={`relative flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all focus-within:ring-2 focus-within:ring-[#3aa39f] ${
                                                        isSelected
                                                            ? 'border-[#0f766e] bg-[#f0faf9] shadow-sm'
                                                            : 'border-stone-300 bg-white hover:border-stone-400 hover:bg-stone-50'
                                                    }`}
                                                >
                                                    <input
                                                        type="radio"
                                                        name="furnished"
                                                        value={option.value}
                                                        checked={isSelected}
                                                        onChange={handleInput}
                                                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#0f766e]"
                                                    />
                                                    <span className="block">
                                                        <span className="block text-sm font-semibold text-stone-900">
                                                            {option.label}
                                                        </span>
                                                        <span className="mt-0.5 block text-xs leading-snug text-stone-500">
                                                            {option.description}
                                                        </span>
                                                    </span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                </fieldset>
                            </div>
                        </fieldset>

                        {/* Step 05: Add 360°/VR Photo */}
                        <fieldset
                            id="section-photo"
                            className="property-form-card overflow-hidden rounded-2xl bg-white shadow-sm"
                        >
                            <SectionHeader
                                number="05"
                                title="Add 360° / VR Photo"
                                subtitle="Upload an equirectangular panoramic image to power the virtual tour."
                                icon={
                                    <svg
                                        className="h-5 w-5"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                                        />
                                    </svg>
                                }
                            />
                            <div className="property-form-body p-6 sm:p-8">
                                <label
                                    htmlFor="pf-vr-image"
                                    className="mb-3 block text-sm font-semibold text-stone-800"
                                >
                                    360° Panoramic Image{' '}
                                    <span className="text-red-600" aria-hidden="true">
                                        *
                                    </span>
                                </label>

                                <input
                                    ref={fileInputRef}
                                    id="pf-vr-image"
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageChange}
                                    className="pf-visually-hidden"
                                    aria-describedby={
                                        imageError
                                            ? 'pf-vr-hint pf-vr-error'
                                            : 'pf-vr-hint'
                                    }
                                    aria-invalid={imageError ? 'true' : 'false'}
                                />

                                {!selectedImage ? (
                                    <label
                                        htmlFor="pf-vr-image"
                                        onDragOver={handleDragOver}
                                        onDragLeave={handleDragLeave}
                                        onDrop={handleDrop}
                                        className={`flex min-h-[200px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all ${
                                            isDragging
                                                ? 'border-[#0f766e] bg-[#e6f4f3]'
                                                : imageError
                                                  ? 'border-red-500 bg-red-50/70'
                                                  : 'border-stone-300 bg-[#faf7f2] hover:border-[#0f766e] hover:bg-[#f0faf9]'
                                        }`}
                                    >
                                        <div
                                            className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#0f766e] shadow-sm ring-1 ring-stone-200"
                                            aria-hidden="true"
                                        >
                                            <svg
                                                className="h-7 w-7"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                                strokeWidth="1.7"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
                                                />
                                            </svg>
                                        </div>
                                        <p className="text-base font-semibold text-stone-900">
                                            Click to upload{' '}
                                            <span className="font-normal text-stone-600">
                                                or drag and drop your 360° photo
                                            </span>
                                        </p>
                                        <p
                                            id="pf-vr-hint"
                                            className="mt-1.5 text-xs text-stone-500"
                                        >
                                            Supports JPG, PNG, or WebP · 2:1 panoramic
                                            aspect ratio recommended
                                        </p>
                                    </label>
                                ) : (
                                    <div className="overflow-hidden rounded-2xl border border-[#cde8e6] bg-[#faf7f2]">
                                        {imagePreviewUrl && (
                                            <div className="relative h-56 w-full overflow-hidden bg-stone-900 sm:h-64">
                                                <img
                                                    src={imagePreviewUrl}
                                                    alt="Uploaded 360° panoramic preview"
                                                    className="h-full w-full object-cover"
                                                />
                                                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-stone-950/75 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                                                    <span
                                                        className="h-1.5 w-1.5 rounded-full bg-[#5eead4]"
                                                        aria-hidden="true"
                                                    />
                                                    360° Ready
                                                </span>
                                            </div>
                                        )}
                                        <div className="flex flex-wrap items-center justify-between gap-4 p-4">
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-semibold text-stone-900">
                                                    {selectedImage.name}
                                                </p>
                                                <p
                                                    id="pf-vr-hint"
                                                    className="text-xs text-stone-500"
                                                >
                                                    {formatFileSize(selectedImage.size)}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <label
                                                    htmlFor="pf-vr-image"
                                                    className="inline-flex min-h-[40px] cursor-pointer items-center rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 transition-colors hover:bg-stone-50"
                                                >
                                                    Replace
                                                </label>
                                                <button
                                                    type="button"
                                                    onClick={handleRemoveImage}
                                                    className="inline-flex min-h-[40px] items-center rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100"
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {imageError && (
                                    <div
                                        id="pf-vr-error"
                                        className="mt-2 flex items-center gap-1.5 text-sm font-medium text-red-700"
                                        role="alert"
                                    >
                                        <svg
                                            className="h-4 w-4 shrink-0"
                                            viewBox="0 0 20 20"
                                            fill="currentColor"
                                            aria-hidden="true"
                                        >
                                            <path
                                                fillRule="evenodd"
                                                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z"
                                                clipRule="evenodd"
                                            />
                                        </svg>
                                        <span>{imageError}</span>
                                    </div>
                                )}
                            </div>
                        </fieldset>

                        {/* Submit Bar */}
                        <div className="flex flex-col-reverse items-stretch justify-between gap-4 rounded-2xl border border-[#e5ddd0] bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:px-8">
                            <p className="text-xs leading-relaxed text-stone-500">
                                Fields marked with{' '}
                                <span className="font-semibold text-red-600">*</span> are
                                required to publish your listing.
                            </p>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl bg-stone-900 px-8 py-3.5 text-base font-semibold text-white shadow-sm transition-all hover:bg-[#0f766e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
                            >
                                {isSubmitting ? (
                                    <>
                                        <svg
                                            className="h-5 w-5 animate-spin"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            aria-hidden="true"
                                        >
                                            <circle
                                                className="opacity-25"
                                                cx="12"
                                                cy="12"
                                                r="10"
                                                stroke="currentColor"
                                                strokeWidth="4"
                                            />
                                            <path
                                                className="opacity-75"
                                                fill="currentColor"
                                                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                                            />
                                        </svg>
                                        Submitting Property...
                                    </>
                                ) : (
                                    <>
                                        Submit Property
                                        <svg
                                            className="h-4 w-4"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                            strokeWidth="2.2"
                                            aria-hidden="true"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
                                            />
                                        </svg>
                                    </>
                                )}
                            </button>
                        </div>
                    </form>

                    {/* Sticky Sidebar: Progress & Live Listing Preview */}
                    <aside className="space-y-6 lg:sticky lg:top-28 lg:col-span-4">
                        {/* Completion Tracker */}
                        <div className="rounded-2xl border border-[#e5ddd0] bg-white p-6 shadow-sm">
                            <div className="flex items-center justify-between gap-2">
                                <h2 className="text-base font-semibold text-stone-900">
                                    Listing Progress
                                </h2>
                                <span className="rounded-full bg-[#e6f4f3] px-2.5 py-0.5 text-xs font-semibold text-[#0f766e]">
                                    {progressPercent}%
                                </span>
                            </div>
                            <p className="mt-1 text-xs text-stone-500">
                                {completedRequiredCount} of {totalRequiredCount} required
                                details completed
                            </p>
                            <progress
                                className="pf-progress mt-3"
                                value={completedRequiredCount}
                                max={totalRequiredCount}
                                aria-label="Required form fields completion"
                            />

                            <nav aria-label="Form sections" className="mt-5">
                                <ol className="space-y-1">
                                    {SECTIONS.map((section) => {
                                        const isDone = sectionComplete[section.id];
                                        const isActive = activeSection === section.id;
                                        return (
                                            <li key={section.id}>
                                                <a
                                                    href={`#${section.id}`}
                                                    className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm transition-colors ${
                                                        isActive
                                                            ? 'bg-[#f6f1e7] font-semibold text-stone-900'
                                                            : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
                                                    }`}
                                                >
                                                    <span className="flex items-center gap-2.5">
                                                        <span
                                                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                                                                isDone
                                                                    ? 'bg-[#0f766e] text-white'
                                                                    : 'bg-stone-200 text-stone-700'
                                                            }`}
                                                            aria-hidden="true"
                                                        >
                                                            {isDone ? (
                                                                <svg
                                                                    className="h-3.5 w-3.5"
                                                                    viewBox="0 0 20 20"
                                                                    fill="currentColor"
                                                                >
                                                                    <path
                                                                        fillRule="evenodd"
                                                                        d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                                                                        clipRule="evenodd"
                                                                    />
                                                                </svg>
                                                            ) : (
                                                                section.number
                                                            )}
                                                        </span>
                                                        <span>{section.label}</span>
                                                    </span>
                                                    {isDone && (
                                                        <span className="text-[11px] font-medium text-[#0f766e]">
                                                            Done
                                                        </span>
                                                    )}
                                                </a>
                                            </li>
                                        );
                                    })}
                                </ol>
                            </nav>
                        </div>

                        {/* Live Listing Card Preview */}
                        <div className="overflow-hidden rounded-2xl border border-[#e5ddd0] bg-white shadow-sm">
                            <div className="border-b border-[#ece5d8] px-6 py-4">
                                <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500">
                                    Live Card Preview
                                </h2>
                            </div>
                            <div className="p-5">
                                <div className="overflow-hidden rounded-xl border border-stone-200 bg-[#faf7f2]">
                                    <div className="relative h-40 w-full bg-stone-200">
                                        {imagePreviewUrl ? (
                                            <img
                                                src={imagePreviewUrl}
                                                alt="Preview of listing card thumbnail"
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full flex-col items-center justify-center px-4 text-center text-stone-500">
                                                <svg
                                                    className="mb-2 h-8 w-8 text-stone-400"
                                                    fill="none"
                                                    viewBox="0 0 24 24"
                                                    stroke="currentColor"
                                                    strokeWidth="1.5"
                                                    aria-hidden="true"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                                                    />
                                                </svg>
                                                <span className="text-xs font-medium">
                                                    360° photo preview appears here
                                                </span>
                                            </div>
                                        )}
                                        <span className="absolute right-2.5 top-2.5 rounded-full bg-stone-900/80 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                                            For Rent
                                        </span>
                                    </div>
                                    <div className="bg-white p-4">
                                        <div className="flex items-start justify-between gap-2">
                                            <h3 className="truncate text-base font-semibold text-stone-900">
                                                {property.title.trim() ||
                                                    'Your Property Title'}
                                            </h3>
                                        </div>
                                        <p className="mt-1 truncate text-xs text-stone-500">
                                            {property.location.trim() ||
                                                'Location / Address'}
                                            {property.pincode.trim()
                                                ? ` · ${property.pincode.trim()}`
                                                : ''}
                                        </p>

                                        <div className="mt-3 flex flex-wrap gap-1.5">
                                            {property.bhk.trim() && (
                                                <span className="rounded-md bg-[#f0eadc] px-2 py-0.5 text-[11px] font-semibold text-stone-700">
                                                    {property.bhk}
                                                </span>
                                            )}
                                            {property.furnished && (
                                                <span className="rounded-md bg-[#e6f4f3] px-2 py-0.5 text-[11px] font-semibold text-[#0f766e]">
                                                    {property.furnished}
                                                </span>
                                            )}
                                            {property.commuteTime && (
                                                <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                                                    {property.commuteTime} mins
                                                </span>
                                            )}
                                        </div>

                                        <div className="mt-4 flex items-baseline justify-between border-t border-stone-100 pt-3">
                                            <div>
                                                <span className="text-lg font-bold text-stone-900">
                                                    {formatINR(property.rent) || '₹ —'}
                                                </span>
                                                <span className="text-xs text-stone-500">
                                                    {' '}
                                                    / month
                                                </span>
                                            </div>
                                            {property.deposit && (
                                                <span className="text-[11px] text-stone-500">
                                                    Deposit {formatINR(property.deposit)}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </aside>
                </div>
            </main>
        </div>
    );
}

export default PropertyForm;
