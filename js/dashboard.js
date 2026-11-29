(() => {
  const DATA_KEY = "taskmateDashboardData";
  const CURRENT_KEY = "taskmateCurrentUser";
  const todayISO = () => new Date().toISOString().slice(0,10);
  const sample = () => ({
    assignments: [
      {id:"a1",title:"User Experience Review",subject:"Information Systems",due:"2026-12-04",status:"In progress"},
      {id:"a2",title:"Database Design Project",subject:"Database Management",due:"2026-12-08",status:"To do"},
      {id:"a3",title:"Project Risk Management",subject:"Project Management",due:"2026-11-27",status:"Completed"}
    ],
    groups:[{id:"g1",name:"The Study Crew",course:"Database Design Project",members:["A","N","F","S"]},{id:"g2",name:"IM Group 4",course:"User Experience Review",members:["A","M","H"]}],
    contributions:[
      {member:"Ayaa",task:"Prepared project outline",date:"2026-11-27",status:"Completed"},
      {member:"Nadia",task:"Collected research articles",date:"2026-11-28",status:"Completed"}
    ]
  });
  const load = () => { try { const data=JSON.parse(localStorage.getItem(DATA_KEY)); return data && Array.isArray(data.assignments) ? data : sample(); } catch (_) { return sample(); } };
  let data = load(), calendarDate = new Date(), selectedDate = todayISO();
  const $ = id => document.getElementById(id);
  const save = () => localStorage.setItem(DATA_KEY, JSON.stringify(data));
  const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const toast = text => { const el=$("toast"); if(!el)return; el.textContent=text; el.classList.add("show"); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove("show"),2400); };
  const empty = text => `<div class="empty-state">${escapeHTML(text)}</div>`;
  const dateText = date => date ? new Date(date+"T00:00:00").toLocaleDateString("en-MY",{day:"numeric",month:"short",year:"numeric"}) : "No date";
  const statusClass = status => status==="Completed"?"completed":status==="To do"?"todo":"";
  const currentUser = (() => { try{return JSON.parse(localStorage.getItem(CURRENT_KEY)||"null");}catch(_){return null;} })();
  function initUser(){
    if(!currentUser){ window.location.href="login.html"; return; }
    const name=currentUser.name || "Student";
    $("welcomeTitle").textContent=`Hello, ${name.split(" ")[0]}!`;
    $("profileDisplayName").textContent=name;
    $("profileInitial").textContent=name.charAt(0).toUpperCase();
  }
  function renderStats(){
    const list=data.assignments, done=list.filter(x=>x.status==="Completed").length, progress=list.filter(x=>x.status==="In progress").length;
    $("statTotal").textContent=list.length; $("statProgress").textContent=progress; $("statDone").textContent=done; $("statDue").textContent=list.length-done;
    const percent=list.length?Math.round(done/list.length*100):0;
    $("completionPercent").textContent=percent+"%";
    $("completionRing").style.background=`conic-gradient(var(--blue) ${percent*3.6}deg,var(--surface-2) 0deg)`;
    $("completionCaption").textContent=list.length?`${done} of ${list.length} assignments completed.`:"Add your first assignment to get started.";
  }
  function assignmentRow(item){
    return `<div class="assignment-row"><i class="assignment-marker"></i><div class="assignment-row-main"><b>${escapeHTML(item.title)}</b><small>${escapeHTML(item.subject)} · Due ${dateText(item.due)}</small></div><span class="status-pill ${statusClass(item.status)}">${escapeHTML(item.status)}</span></div>`;
  }
  function renderOverview(){
    renderStats();
    const sorted=[...data.assignments].sort((a,b)=>(a.due||"").localeCompare(b.due||"")).slice(0,5);
    $("recentAssignments").innerHTML=sorted.length?sorted.map(assignmentRow).join(""):empty("No assignments yet. Add your first task.");
  }
  function renderAssignments(){
    const search=($("assignmentSearch")?.value||"").toLowerCase(), filter=$("statusFilter")?.value||"all";
    const list=data.assignments.filter(x=>(x.title+" "+x.subject).toLowerCase().includes(search)&&(filter==="all"||x.status===filter));
    $("allAssignments").innerHTML=list.length?list.map(x=>`<article class="assignment-card"><div class="assignment-card-top"><span class="eyebrow">${escapeHTML(x.subject)}</span><span class="status-pill ${statusClass(x.status)}">${escapeHTML(x.status)}</span></div><h3>${escapeHTML(x.title)}</h3><p>Keep track of your work and update its status as you progress.</p><div class="assignment-card-bottom"><span>◷ Due ${dateText(x.due)}</span><div class="card-actions"><button data-edit="${x.id}">Edit</button><button data-delete="${x.id}">Delete</button></div></div></article>`).join(""):empty("No assignments match your search.");
  }
  function renderGroups(){
    $("groupCards").innerHTML=data.groups.length?data.groups.map(g=>`<article class="group-card"><span class="eyebrow">STUDY GROUP</span><h3>${escapeHTML(g.name)}</h3><p>${escapeHTML(g.course)}</p><div class="group-members">${g.members.map(m=>`<span>${escapeHTML(m)}</span>`).join("")}</div></article>`).join(""):empty("No groups yet. Add a group to get started.");
  }
  function renderContributions(){
    $("contributionRows").innerHTML=data.contributions.length?data.contributions.map(c=>`<tr><td>${escapeHTML(c.member)}</td><td>${escapeHTML(c.task)}</td><td>${dateText(c.date)}</td><td><span class="status-pill completed">${escapeHTML(c.status)}</span></td></tr>`).join(""):`<tr><td colspan="4">No contribution records yet.</td></tr>`;
  }
  function renderCalendar(){
    const year=calendarDate.getFullYear(), month=calendarDate.getMonth();
    $("calendarMonth").textContent=calendarDate.toLocaleDateString("en-MY",{month:"long",year:"numeric"});
    const first=new Date(year,month,1), start=first.getDay(), days=new Date(year,month+1,0).getDate(), prevDays=new Date(year,month,0).getDate();
    const names=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
    let html=names.map(n=>`<div class="calendar-cell heading">${n}</div>`).join("");
    for(let i=0;i<42;i++){
      let day, date, muted=false;
      if(i<start){day=prevDays-start+i+1;date=new Date(year,month-1,day);muted=true;}
      else if(i>=start+days){day=i-start-days+1;date=new Date(year,month+1,day);muted=true;}
      else{day=i-start+1;date=new Date(year,month,day);}
      const iso=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
      const has=data.assignments.some(a=>a.due===iso&&a.status!=="Completed");
      html+=`<button class="calendar-cell ${muted?"muted":""} ${iso===todayISO()?"today":""} ${iso===selectedDate?"selected":""} ${has?"has-event":""}" data-date="${iso}">${day}</button>`;
    }
    $("calendarGrid").innerHTML=html;
    const events=data.assignments.filter(a=>a.due===selectedDate);
    $("calendarEvents").innerHTML=`<b>${dateText(selectedDate)}</b><div style="margin-top:8px">${events.length?events.map(a=>`<p>${escapeHTML(a.title)} · ${escapeHTML(a.status)}</p>`).join(""):"<p>No assignment deadlines on this date.</p>"}</div>`;
  }
  function renderAll(){renderOverview();renderAssignments();renderGroups();renderContributions();renderCalendar();}
  function openModal(item){
    $("assignmentForm").reset(); $("editAssignmentId").value=item?.id||"";
    $("modalTitle").textContent=item?"Edit assignment":"Add assignment";
    $("assignmentTitle").value=item?.title||""; $("assignmentSubject").value=item?.subject||"";
    $("assignmentDue").value=item?.due||""; $("assignmentStatus").value=item?.status||"To do";
    $("modalBackdrop").classList.add("open"); $("assignmentTitle").focus();
  }
  function closeModal(){$("modalBackdrop").classList.remove("open");}
  function navigate(view){
    document.querySelectorAll(".view-section").forEach(s=>s.classList.toggle("active",s.id==="view-"+view));
    document.querySelectorAll(".nav-item[data-view]").forEach(a=>a.classList.toggle("active",a.dataset.view===view));
    if(view==="calendar")renderCalendar();
    $("sidebar").classList.remove("open");
  }
  document.addEventListener("DOMContentLoaded",()=>{
    initUser(); renderAll();
    document.querySelectorAll("[data-view]").forEach(a=>a.addEventListener("click",e=>{e.preventDefault();navigate(a.dataset.view);}));
    document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.goto)));
    document.querySelectorAll("[data-open-add]").forEach(b=>b.addEventListener("click",()=>openModal()));
    $("closeModal").addEventListener("click",closeModal); $("cancelModal").addEventListener("click",closeModal);
    $("modalBackdrop").addEventListener("click",e=>{if(e.target===$("modalBackdrop"))closeModal();});
    $("assignmentForm").addEventListener("submit",e=>{
      e.preventDefault();
      const id=$("editAssignmentId").value;
      const item={id:id||"a"+Date.now(),title:$("assignmentTitle").value.trim(),subject:$("assignmentSubject").value.trim(),due:$("assignmentDue").value,status:$("assignmentStatus").value};
      if(!item.title||!item.subject||!item.due)return;
      if(id){data.assignments=data.assignments.map(x=>x.id===id?item:x);toast("Assignment updated.");}
      else{data.assignments.push(item);toast("Assignment added.");}
      save();renderAll();closeModal();
    });
    $("allAssignments").addEventListener("click",e=>{
      const edit=e.target.closest("[data-edit]"), del=e.target.closest("[data-delete]");
      if(edit){const item=data.assignments.find(x=>x.id===edit.dataset.edit);if(item)openModal(item);}
      if(del&&confirm("Delete this assignment?")){data.assignments=data.assignments.filter(x=>x.id!==del.dataset.delete);save();renderAll();toast("Assignment deleted.");}
    });
    $("assignmentSearch").addEventListener("input",renderAssignments); $("statusFilter").addEventListener("change",renderAssignments);
    $("prevMonth").addEventListener("click",()=>{calendarDate.setMonth(calendarDate.getMonth()-1);renderCalendar();});
    $("nextMonth").addEventListener("click",()=>{calendarDate.setMonth(calendarDate.getMonth()+1);renderCalendar();});
    $("calendarGrid").addEventListener("click",e=>{const cell=e.target.closest("[data-date]");if(cell){selectedDate=cell.dataset.date;renderCalendar();}});
    $("addGroupButton").addEventListener("click",()=>{
      const name=prompt("Enter group name:");if(!name||!name.trim())return;
      const course=prompt("Enter project or course name:")||"Group project";
      data.groups.push({id:"g"+Date.now(),name:name.trim(),course:course.trim(),members:["Y","M"]});save();renderGroups();toast("Group created.");
    });
    $("addContributionButton").addEventListener("click",()=>{
      const member=prompt("Member name:");if(!member||!member.trim())return;
      const task=prompt("What contribution was completed?");if(!task||!task.trim())return;
      data.contributions.push({member:member.trim(),task:task.trim(),date:todayISO(),status:"Completed"});save();renderContributions();toast("Contribution recorded.");
    });
    $("logoutButton").addEventListener("click",()=>{localStorage.removeItem(CURRENT_KEY);window.location.href="home.html";});
    $("profileChip").addEventListener("click",()=>toast("Profile: "+(currentUser?.name||"Student")+" · "+(currentUser?.email||"")));
    $("mobileMenu").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
  });
})();