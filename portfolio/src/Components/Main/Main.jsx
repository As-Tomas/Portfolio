import { useEffect, useRef, useState } from 'react';
import projectSavedData from '../../../public/data/ProjectsData';
import ProjectCard from '../ProjectCard/ProjectCard';
import ProjectsNav from '../ProjectCard/ProjectsNav';
import GlassPlate from './Components/GlassPlate';

const projectData = [...projectSavedData].reverse();

const Main = ({ content, setContent }) => {
  const [selectedProjectId, setSelectedProjectId] = useState(projectData[0].id);
  const projectCardRef = useRef(null);
  const mainContentRef = useRef(null);
  const prevContentRef = useRef(content);

  const handleProjectSelect = projectId => {
    setSelectedProjectId(projectId);
    if (window.innerWidth < 1024) {
      window.requestAnimationFrame(() => {
        projectCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        projectCardRef.current?.focus({ preventScroll: true });
      });
    }
  };

  const selectedProject = projectData.find(project => project.id === selectedProjectId);

  // Scroll to content on mobile when content changes from header navigation
  useEffect(() => {
    if (prevContentRef.current !== content) {
      prevContentRef.current = content;

      if (window.innerWidth < 768 && mainContentRef.current) {
        window.requestAnimationFrame(() => {
          mainContentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    }
  }, [content]);

  return (
    <div ref={mainContentRef} className='flex flex-col gap-12'>
      {content === 'about' && <GlassPlate setContent={setContent} />}

      {content === 'projects' && (
        <div className='flex flex-col items-center gap-10'>
          <div id='project-card-container' ref={projectCardRef} tabIndex='-1' className='outline-none focus-visible:ring-2 focus-visible:ring-emerald-400'>
            <ProjectCard key={selectedProjectId} project={selectedProject} />
          </div>

          <div
            id='project-selector-panel'
            className='glass-panel mx-auto w-full max-w-[1100px] px-6 py-5 text-white/80 sm:px-8 sm:py-6'
          >
            <div className='flex w-full flex-col gap-8 lg:flex-row lg:items-center lg:justify-between'>
              <div id='project-selector-heading' className='space-y-1 lg:max-w-[280px] lg:shrink-0'>
                <h3 id='project-selector-title' className='text-xl font-semibold text-white'>
                  Select a project
                </h3>
              </div>
              <ProjectsNav
                onProjectSelect={handleProjectSelect}
                projectData={projectData}
                selectedProjectId={selectedProjectId}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Main;
