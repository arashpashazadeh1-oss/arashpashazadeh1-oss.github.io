(() => {
  const project = {
    id: 'razi-muskingum', kind: 'research', category: 'Hydrology & Water Resources',
    title: 'Muskingum Models for Flood Routing in Multi-Branch River Systems',
    status: 'Completed', year: '2018', role: 'M.Sc. Researcher',
    organization: 'Razi University', location: 'Razi University · Kermanshah, Iran',
    latitude: 34.39093, longitude: 47.11234,
    summary: 'Investigated how flood waves from multiple river branches combine downstream using Muskingum routing models that account for tributary and lateral inflows.',
    methods: 'Hydrologic modeling, Flood routing, Nonlinear Muskingum models',
    overview: 'A flood wave changes as it travels along a river. When tributaries join the main channel, the timing and magnitude of each inflow affect the downstream flood peak. This master’s research examined how Muskingum models can represent these combined inflows and estimate the downstream hydrograph.',
    highlights: ['M.Sc. thesis · Development of Hydrologic Models for Flow Routing in Multiple-Branch Systems', 'Water Engineering and Hydraulic Structures · 2015–2018', 'Supervisor · Dr. Mitra Javan']
  };
  const items = window.PORTFOLIO_PROJECTS || [];
  if (!items.some(p => p.id === project.id)) window.PORTFOLIO_PROJECTS = [...items, project];
})();
