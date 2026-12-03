import { useLayoutEffect } from 'react';
import { waapi } from 'animejs/waapi';

// El contenido ya está en su posición final, incluso con movimiento reducido.
export default function usePanelMotion(ref, identity = null) {
  useLayoutEffect(() => {
    const node = ref.current;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!node || preference.matches || !node.animate) return;
    const animation = waapi.animate(node, {
      opacity: [0.8, 1],
      translateY: [5, 0],
      duration: 250,
      ease: 'outCubic',
    });
    const stop = () => { if (preference.matches) animation.revert(); };
    preference.addEventListener('change', stop);
    return () => {
      preference.removeEventListener('change', stop);
      animation.revert();
    };
  }, [ref, identity]);
}
