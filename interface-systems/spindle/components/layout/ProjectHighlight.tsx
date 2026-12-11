'use client';

import { useEffect } from 'react';

/**
 * Global highlight grammar (§8), behavior only:
 * - Hovering a project glyph highlights every element with the same
 *   data-project and dims the rest to 40%.
 * - Hovering an agent chip pulses every node of the same role.
 */
export function ProjectHighlight() {
  useEffect(() => {
    let currentProject: string | null = null;
    let currentAgent: string | null = null;

    const clearProject = () => {
      if (!currentProject) return;
      document.body.classList.remove('project-focus');
      document
        .querySelectorAll(`[data-project="${currentProject}"].is-match`)
        .forEach((el) => el.classList.remove('is-match'));
      currentProject = null;
    };

    const clearAgent = () => {
      if (!currentAgent) return;
      document
        .querySelectorAll(`[data-agent="${currentAgent}"].is-pulsing`)
        .forEach((el) => el.classList.remove('is-pulsing'));
      currentAgent = null;
    };

    const onOver = (e: PointerEvent) => {
      const target = (e.target as HTMLElement).closest?.('[data-glyph-hover], [data-agent-chip]') as
        | HTMLElement
        | null;
      if (!target) return;

      const project = target.dataset.glyphHover;
      if (project && project !== currentProject) {
        clearProject();
        currentProject = project;
        document.body.classList.add('project-focus');
        document
          .querySelectorAll(`[data-project="${project}"]`)
          .forEach((el) => el.classList.add('is-match'));
      }

      const agent = target.dataset.agentChip;
      if (agent && agent !== currentAgent) {
        clearAgent();
        currentAgent = agent;
        document
          .querySelectorAll(`[data-agent="${agent}"]`)
          .forEach((el) => el.classList.add('is-pulsing'));
      }
    };

    const onOut = (e: PointerEvent) => {
      const related = e.relatedTarget as HTMLElement | null;
      if (!related?.closest?.('[data-glyph-hover], [data-agent-chip]')) {
        clearProject();
        clearAgent();
      }
    };

    document.addEventListener('pointerover', onOver, { passive: true });
    document.addEventListener('pointerout', onOut, { passive: true });
    return () => {
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerout', onOut);
    };
  }, []);

  return null;
}