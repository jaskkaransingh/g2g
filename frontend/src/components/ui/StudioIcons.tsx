import React from 'react';

export interface GlyphProps {
    size?: number;
    className?: string;
    active?: boolean;
}

/**
 * Custom Human-Crafted Architectural Glyphs
 * Designed with geometric precision and crisp technical vectors to avoid generic icon template looks.
 */

export const CurriculumGlyph: React.FC<GlyphProps> = ({ size = 18, className = '', active = false }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={active ? 2.2 : 1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        {/* Layered Architectural Knowledge Matrix */}
        <path d="M4 6L12 2L20 6L12 10L4 6Z" />
        <path d="M4 11.5L12 15.5L20 11.5" />
        <path d="M4 17L12 21L20 17" />
        <line x1="12" y1="10" x2="12" y2="21" strokeDasharray="1.5 1.5" />
    </svg>
);

export const RoadmapGlyph: React.FC<GlyphProps> = ({ size = 18, className = '', active = false }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={active ? 2.2 : 1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        {/* Directed Acyclic Career Vector Graph */}
        <circle cx="6" cy="18" r="2.5" />
        <circle cx="12" cy="10" r="2.5" />
        <circle cx="18" cy="5" r="2.5" />
        <path d="M7.8 16.2L10.2 11.8" />
        <path d="M13.8 8.6L16.2 6.4" />
        <path d="M6 15.5V8C6 6.3 7.3 5 9 5H15.5" strokeDasharray="2 2" />
    </svg>
);

export const SkillMatrixGlyph: React.FC<GlyphProps> = ({ size = 18, className = '', active = false }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={active ? 2.2 : 1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        {/* Precision Radar / Reticle Matrix */}
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="4.5" strokeDasharray="2 2" />
        <line x1="12" y1="3" x2="12" y2="21" />
        <line x1="3" y1="12" x2="21" y2="12" />
        <circle cx="15.5" cy="8.5" r="1.5" fill="currentColor" />
    </svg>
);

export const LabStudioGlyph: React.FC<GlyphProps> = ({ size = 18, className = '', active = false }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={active ? 2.2 : 1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        {/* Architectural Logic Terminal Bracket */}
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M7 9L10 12L7 15" />
        <line x1="12" y1="15" x2="17" y2="15" />
        <line x1="3" y1="8" x2="21" y2="8" strokeDasharray="1 2" />
    </svg>
);

export const AssessmentGlyph: React.FC<GlyphProps> = ({ size = 18, className = '', active = false }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={active ? 2.2 : 1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        {/* Verification Crest / Architectural Diploma */}
        <path d="M12 3L19 7V13C19 17.5 16 20.3 12 21.5C8 20.3 5 17.5 5 13V7L12 3Z" />
        <path d="M9 12L11.2 14.2L15.5 9.8" />
    </svg>
);

export const AIMentorshipGlyph: React.FC<GlyphProps> = ({ size = 18, className = '', active = false }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={active ? 2.2 : 1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        {/* Neural Signal Synapse Core */}
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2V5" />
        <path d="M12 19V22" />
        <path d="M4.93 4.93L7.05 7.05" />
        <path d="M16.95 16.95L19.07 19.07" />
        <path d="M2 12H5" />
        <path d="M19 12H22" />
        <path d="M4.93 19.07L7.05 16.95" />
        <path d="M16.95 7.05L19.07 4.93" />
    </svg>
);

export const CareerEngineGlyph: React.FC<GlyphProps> = ({ size = 18, className = '', active = false }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={active ? 2.2 : 1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        {/* Vector Propulsion Opportunity Compass */}
        <circle cx="12" cy="12" r="9" />
        <polygon points="14.5,9.5 12.8,14.8 9.5,14.5 11.2,9.2" fill={active ? 'currentColor' : 'none'} />
        <line x1="12" y1="3" x2="12" y2="5" />
        <line x1="12" y1="19" x2="12" y2="21" />
        <line x1="3" y1="12" x2="5" y2="12" />
        <line x1="19" y1="12" x2="21" y2="12" />
    </svg>
);
