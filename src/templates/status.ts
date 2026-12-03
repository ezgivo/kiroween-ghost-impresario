import type { Script } from '../engine/types';

export const status = (s: Script): string => `# Status: ${s.name}

Current act: 1

- [ ] Act 1: Foundation
- [ ] Act 2: Features
- [ ] Act 3: Integration, tests and polish
`;
