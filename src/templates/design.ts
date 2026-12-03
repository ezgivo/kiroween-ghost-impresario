import type { Script } from '../engine/types';

export const design = (s: Script): string => `# Design: ${s.name}

## Overview
${s.pitch}

## Users
${s.audience}

## Components
${s.features.map((f) => `- ${f}`).join('\n')}

## Data and storage
${s.props}

## Non-goals
${s.boundaries}

## Verification
${s.criteria.map((c) => `- ${c}`).join('\n')}
`;
