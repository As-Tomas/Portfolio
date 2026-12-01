import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";

export default function ProjectsNav({
  onProjectSelect,
  projectData,
  selectedProjectId,
}: {
  onProjectSelect: (projectId: number) => void;
  projectData: Array<{ id: number; name: string; technologies: string[] }>;
  selectedProjectId: number;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const drag = useRef<{ id: number; startX: number; scrollLeft: number } | null>(null);
  const dragged = useRef(false);

  useEffect(() => {
    const list = listRef.current;
    const selected = list?.querySelector(`#project-dock-item-${selectedProjectId}`);
    if (!list || !selected) return;

    const area = list.getBoundingClientRect();
    const item = selected.getBoundingClientRect();
    const left = item.left < area.left ? item.left - area.left : Math.max(0, item.right - area.right);
    if (left) {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      list.scrollBy({ left, behavior: reducedMotion ? "auto" : "smooth" });
    }
  }, [selectedProjectId]);

  const handlePointerDown = (event: PointerEvent<HTMLUListElement>) => {
    if (drag.current) return;
    dragged.current = false;
    if (event.pointerType === "touch" || event.button !== 0) return;

    drag.current = {
      id: event.pointerId,
      startX: event.clientX,
      scrollLeft: event.currentTarget.scrollLeft,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLUListElement>) => {
    const start = drag.current;
    if (start?.id !== event.pointerId) return;

    const list = event.currentTarget;
    const delta = event.clientX - start.startX;
    if (!dragged.current) {
      if (Math.abs(delta) <= 5) return;

      dragged.current = true;
      setIsDragging(true);
      try {
        list.setPointerCapture(event.pointerId);
      } catch {
        // The pointer can end before capture is processed.
      }
    }
    list.scrollLeft = start.scrollLeft - delta;
  };

  const stopDragging = (event: PointerEvent<HTMLUListElement>) => {
    if (drag.current?.id !== event.pointerId) return;

    drag.current = null;
    setIsDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const preventDragClick = (event: MouseEvent<HTMLUListElement>) => {
    if (dragged.current && event.detail > 0) {
      event.preventDefault();
      event.stopPropagation();
      dragged.current = false;
    }
  };

  return (
    <nav
      aria-label="Project picker"
      className="flex w-full min-w-0 flex-col items-center gap-2 lg:items-end"
    >
      <span className="text-xs uppercase tracking-[0.3em] text-white/60">
        drag to explore
      </span>
      <ul
        id="project-dock-list"
        ref={listRef}
        className={`flex min-h-[4rem] w-full select-none items-center gap-4 overflow-x-auto overscroll-x-contain rounded-3xl border border-white/20 bg-white/10 px-5 py-3 [scrollbar-width:thin] lg:min-h-[5rem] ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
        onPointerLeave={stopDragging}
        onLostPointerCapture={event => {
          if (event.target === event.currentTarget) stopDragging(event);
        }}
        onClickCapture={preventDragClick}
      >
        {projectData.map(project => (
          <li key={project.id} id={`project-dock-item-${project.id}`} className="shrink-0">
            <button
              type="button"
              aria-label={project.name}
              aria-pressed={project.id === selectedProjectId}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/20 bg-white/10 p-2 hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 aria-pressed:border-white/60 aria-pressed:bg-white/30 motion-safe:transition-transform motion-safe:duration-200 lg:motion-safe:hover:scale-125 lg:motion-safe:focus-visible:scale-125"
              onClick={() => onProjectSelect(project.id)}
            >
              <img
                src={project.technologies[0]}
                alt=""
                className="pointer-events-none h-full w-full object-contain"
                draggable={false}
              />
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
