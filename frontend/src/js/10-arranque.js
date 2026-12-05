(async()=>{const h=await api("/health");
 if(h&&h.ok){API=true;AI=h.ollama;const r=await api("/auth/me");ME=(r&&r.user)||null;if(ME)sync(await api("/state"));await loadCourses()}
 setUser();applyPrefs();render()})();
