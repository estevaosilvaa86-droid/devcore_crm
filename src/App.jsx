import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard, Users, WalletCards, Target, CalendarDays, Search, Bell,
  Plus, MoreHorizontal, ArrowUpRight, ArrowDownRight, X, Check, Trash2,
  ChevronRight, ChevronLeft, TrendingUp, Clock3, Menu, LogOut,
  ClipboardList, Stethoscope, Eye, EyeOff, LockKeyhole, Mail, CalendarCheck,
  UserRound, ShieldCheck, KeyRound, FileCheck2, PackagePlus, Dumbbell,
  HeartPulse, ClipboardCheck, MessageCircle, Download, BarChart3,
  Printer, CreditCard, Copy
} from 'lucide-react';

const api = async (url, options = {}, tokenKey = 'devcore-crm-token') => {
  const token = sessionStorage.getItem(tokenKey);
  const response = await fetch(`/api${url}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    },
    ...options
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const error = new Error(body?.error || 'Não foi possível concluir a operação');
    error.status = response.status;
    throw error;
  }
  return response.status === 204 ? null : response.json();
};

const money = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
const dateLabel = value => value ? new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : 'Não agendada';
const timeLabel = value => value ? new Date(value).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
}[character]));

function Logo() {
  return <div className="brand"><img src="/devcore-symbol.png" alt="DevCore Tecnologia"/></div>;
}

function Sidebar({ page, setPage, open, setOpen, onLogout, profile }) {
  const links = [
    ['dashboard', LayoutDashboard, 'Visão geral'],
    ['patients', Users, 'Pacientes'],
    ['schedule', CalendarCheck, 'Agenda'],
    ['records', ClipboardList, 'Prontuários'],
    ['packages', PackagePlus, 'Pacotes'],
    ['exercises', Dumbbell, 'Exercícios'],
    ['consents', FileCheck2, 'LGPD'],
    ['financial', WalletCards, 'Financeiro'],
    ['reports', BarChart3, 'Relatórios'],
    ['goals', Target, 'Metas'],
  ];
  return <>
    {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} />}
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <Logo />
      <nav>
        <p>MENU PRINCIPAL</p>
        {links.map(([key, Icon, label]) => (
          <button key={key} className={page === key ? 'active' : ''} onClick={() => { setPage(key); setOpen(false); }}>
            <Icon size={20} /><span>{label}</span>{page === key && <ChevronRight size={16} />}
          </button>
        ))}
      </nav>
      <div className="sidebar-help">
        <div className="help-icon"><CalendarDays size={22}/></div>
        <strong>Agenda inteligente</strong>
        <span>Organize seus atendimentos em um só lugar.</span>
      </div>
      <div className="profile">
        <button className="profile-main" onClick={() => { setPage('profile'); setOpen(false); }}>
          <div className="avatar">{profile.fullName.split(' ').map(n=>n[0]).slice(0,2).join('')}</div>
          <div><strong>{profile.fullName}</strong><span>Ver perfil</span></div>
        </button>
        <button className="logout-button" onClick={onLogout} aria-label="Sair"><LogOut size={18}/></button>
      </div>
    </aside>
  </>;
}

function Header({ title, subtitle, setOpen, setPage, notify, profile, onLogout }) {
  return <header className="topbar">
    <button className="mobile-menu" onClick={() => setOpen(true)}><Menu/></button>
    <div><h1>{title}</h1><p>{subtitle}</p></div>
    <div className="top-actions">
      <GlobalSearch setPage={setPage}/>
      <button className="icon-btn" onClick={() => notify('Você está em dia com os atendimentos.')} aria-label="Notificações"><Bell size={20}/><i/></button>
      <button className="top-avatar-button" onClick={() => setPage('profile')} aria-label="Abrir perfil"><div className="top-avatar">{profile.fullName.split(' ').map(n=>n[0]).slice(0,2).join('')}</div></button>
      <button className="header-logout" onClick={onLogout} aria-label="Sair do sistema" title="Sair do sistema"><LogOut size={18}/><span>Sair</span></button>
    </div>
  </header>;
}

function GlobalSearch({ setPage }) {
  const [query,setQuery]=useState('');
  const [results,setResults]=useState([]);
  useEffect(()=>{
    if(query.length<2){setResults([]);return}
    api('/patients').then(patients=>{
      setResults(patients.filter(p=>`${p.name} ${p.diagnosis}`.toLowerCase().includes(query.toLowerCase())).slice(0,5));
    }).catch(()=>setResults([]));
  },[query]);
  return <div className="global-search-wrap"><div className="global-search"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar paciente..."/></div>{query.length>=2&&<div className="global-search-results">{results.length?results.map(p=><button key={p.id} onClick={()=>{setPage('patients');setQuery('')}}><strong>{p.name}</strong><span>{p.diagnosis}</span></button>):<span>Nenhum paciente encontrado</span>}</div>}</div>;
}

function StatCard({ label, value, detail, icon: Icon, tone, trend }) {
  return <div className="stat-card">
    <div className={`stat-icon ${tone}`}><Icon size={22}/></div>
    <div className="stat-copy"><span>{label}</span><strong>{value}</strong><small>{trend === 'up' ? <ArrowUpRight size={14}/> : trend === 'down' ? <ArrowDownRight size={14}/> : null}{detail}</small></div>
  </div>;
}

function Dashboard({ patients, appointments, transactions, goals, profile, setPage }) {
  const dashboard = useMemo(() => {
    const income = transactions.filter(t => t.type === 'income' && t.status === 'paid').reduce((s,t) => s+t.amount,0);
    const expense = transactions.filter(t => t.type === 'expense' && t.status === 'paid').reduce((s,t) => s+t.amount,0);
    return { income, expense, balance: income-expense, pending: transactions.filter(t=>t.type==='income'&&t.status==='pending').reduce((s,t)=>s+t.amount,0) };
  }, [transactions]);
  const active = patients.filter(p => p.status === 'active').length;
  const upcoming = appointments.filter(a => a.status==='scheduled'||a.status==='confirmed').sort((a,b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)).slice(0,4);
  return <div className="content">
    <div className="welcome-row">
      <div><h2>Bom dia, {profile.fullName}!</h2><p>Acompanhe o crescimento da sua clínica hoje.</p></div>
      <button className="primary" onClick={() => setPage('patients')}><Plus size={18}/> Novo paciente</button>
    </div>
    <section className="stats-grid">
      <StatCard label="Pacientes ativos" value={active} detail="pacientes em tratamento" icon={Users} tone="purple" trend="up"/>
      <StatCard label="Receita do mês" value={money(dashboard.income)} detail="receita recebida" icon={TrendingUp} tone="green" trend="up"/>
      <StatCard label="Saldo disponível" value={money(dashboard.balance)} detail="após despesas" icon={WalletCards} tone="blue"/>
      <StatCard label="A receber" value={money(dashboard.pending)} detail="pagamentos pendentes" icon={Clock3} tone="orange"/>
    </section>
    <section className="dashboard-grid">
      <div className="card overview">
        <div className="card-head"><div><h3>Visão financeira</h3><p>Entradas e despesas do mês</p></div><button className="text-btn" onClick={()=>setPage('financial')}>Ver detalhes <ChevronRight size={15}/></button></div>
        <div className="financial-summary"><div><span>Receitas</span><strong>{money(dashboard.income)}</strong></div><div><span>Despesas</span><strong>{money(dashboard.expense)}</strong></div></div>
        <div className="chart">
          {[28,42,36,58,48,68,62,76,72,88,82,96].map((h,i)=><div key={i} className="bar-wrap"><div className="bar" style={{height:`${h}%`}}/><span>{i+1}</span></div>)}
        </div>
      </div>
      <div className="card appointments">
        <div className="card-head"><div><h3>Próximos atendimentos</h3><p>Agenda dos próximos dias</p></div><button className="icon-btn subtle" onClick={()=>setPage('schedule')} aria-label="Abrir agenda"><MoreHorizontal/></button></div>
        {upcoming.map(p => <div className="appointment" key={p.id}>
          <div className="date-box"><strong>{new Date(`${p.date}T12:00`).getDate()}</strong><span>{new Date(`${p.date}T12:00`).toLocaleDateString('pt-BR',{month:'short'})}</span></div>
          <div className="appointment-info"><strong>{p.patientName}</strong><span>{p.type}</span></div>
          <div className="time"><Clock3 size={14}/>{p.time}</div>
        </div>)}
      </div>
    </section>
    <section className="bottom-grid">
      <div className="card recent">
        <div className="card-head"><div><h3>Pacientes recentes</h3><p>Últimos cadastros</p></div><button className="text-btn" onClick={()=>setPage('patients')}>Ver todos <ChevronRight size={15}/></button></div>
        {patients.slice(0,4).map(p => <div className="patient-row" key={p.id}>
          <div className="mini-avatar">{p.name.split(' ').map(n=>n[0]).slice(0,2).join('')}</div>
          <div><strong>{p.name}</strong><span>{p.diagnosis}</span></div>
          <span className={`status ${p.status}`}>{p.status==='active'?'Ativo':'Inativo'}</span>
          <ChevronRight size={17}/>
        </div>)}
      </div>
      <div className="card goals-card">
        <div className="card-head"><div><h3>Metas do mês</h3><p>Seu progresso atual</p></div><button className="text-btn" onClick={()=>setPage('goals')}>Ver metas <ChevronRight size={15}/></button></div>
        {goals.slice(0,3).map(g => {
          const pct=Math.min(100,Math.round(g.current/g.target*100));
          return <div className="goal-mini" key={g.id}><div><strong>{g.title}</strong><span>{pct}% concluído</span></div><div className="progress"><i style={{width:`${pct}%`}}/></div></div>
        })}
      </div>
    </section>
  </div>;
}

function Patients({ patients, reload, notify }) {
  const [search,setSearch]=useState('');
  const [modal,setModal]=useState(false);
  const [editing,setEditing]=useState(null);
  const [form,setForm]=useState({name:'',phone:'',email:'',age:'',diagnosis:'',totalSessions:'10',value:'180',nextAppointment:''});
  const filtered=patients.filter(p=>`${p.name} ${p.diagnosis}`.toLowerCase().includes(search.toLowerCase()));
  const open=(p=null)=>{setEditing(p);setForm(p?{...p}: {name:'',phone:'',email:'',age:'',diagnosis:'',totalSessions:'10',value:'180',nextAppointment:''});setModal(true)};
  const save=async(e)=>{
    e.preventDefault();
    const payload={...form,age:Number(form.age),totalSessions:Number(form.totalSessions),value:Number(form.value)};
    await api(editing?`/patients/${editing.id}`:'/patients',{method:editing?'PUT':'POST',body:JSON.stringify(payload)});
    setModal(false); await reload(); notify(editing?'Paciente atualizado':'Paciente cadastrado');
  };
  const remove=async(p)=>{if(confirm(`Excluir ${p.name}?`)){await api(`/patients/${p.id}`,{method:'DELETE'});await reload();notify('Paciente excluído')}};
  return <div className="content">
    <div className="page-title"><div><h2>Pacientes</h2><p>Gerencie cadastros, tratamentos e agendamentos.</p></div><button className="primary" onClick={()=>open()}><Plus size={18}/> Novo paciente</button></div>
    <div className="card table-card">
      <div className="table-toolbar"><div className="table-search"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar paciente..."/></div><span>{filtered.length} pacientes</span></div>
      <div className="table-scroll"><table><thead><tr><th>Paciente</th><th>Contato</th><th>Diagnóstico</th><th>Progresso</th><th>Status</th><th></th></tr></thead><tbody>
        {filtered.map(p=><tr key={p.id}><td><div className="table-person"><div className="mini-avatar">{p.name.split(' ').map(n=>n[0]).slice(0,2).join('')}</div><div><strong>{p.name}</strong><span>{p.age} anos</span></div></div></td><td><strong>{p.phone}</strong><span>{p.email}</span></td><td>{p.diagnosis}</td><td><div className="progress-label"><span>{p.sessions}/{p.totalSessions} sessões</span><div className="progress"><i style={{width:`${p.sessions/p.totalSessions*100}%`}}/></div></div></td><td><span className={`status ${p.status}`}>{p.status==='active'?'Ativo':'Inativo'}</span></td><td><button className="row-action" onClick={()=>open(p)}>Editar</button><button className="row-action danger" onClick={()=>remove(p)}><Trash2 size={15}/></button></td></tr>)}
      </tbody></table></div>
    </div>
    {modal&&<div className="modal-backdrop"><form className="modal" onSubmit={save}><div className="modal-head"><div><h3>{editing?'Editar paciente':'Novo paciente'}</h3><p>Preencha os dados do paciente</p></div><button type="button" onClick={()=>setModal(false)}><X/></button></div><div className="form-grid">
      <label className="full">Nome completo<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
      <label>Telefone<input required value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label><label>E-mail<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label>
      <label>Idade<input type="number" value={form.age} onChange={e=>setForm({...form,age:e.target.value})}/></label><label>Valor da sessão<input type="number" value={form.value} onChange={e=>setForm({...form,value:e.target.value})}/></label>
      <label className="full">Diagnóstico<input required value={form.diagnosis} onChange={e=>setForm({...form,diagnosis:e.target.value})}/></label>
      <label>Total de sessões<input type="number" value={form.totalSessions} onChange={e=>setForm({...form,totalSessions:e.target.value})}/></label><label>Próximo atendimento<input type="datetime-local" value={form.nextAppointment||''} onChange={e=>setForm({...form,nextAppointment:e.target.value})}/></label>
    </div><div className="modal-actions"><button type="button" className="secondary" onClick={()=>setModal(false)}>Cancelar</button><button className="primary"><Check size={18}/> Salvar paciente</button></div></form></div>}
  </div>;
}

function Financial({ patients, profile, transactions, reload, notify }) {
  const [modal,setModal]=useState(false);
  const [receipt,setReceipt]=useState(null);
  const [form,setForm]=useState({description:'',amount:'',type:'income',date:new Date().toISOString().slice(0,10),status:'paid',paymentMethod:'PIX'});
  const income=transactions.filter(t=>t.type==='income'&&t.status==='paid').reduce((s,t)=>s+t.amount,0);
  const expense=transactions.filter(t=>t.type==='expense'&&t.status==='paid').reduce((s,t)=>s+t.amount,0);
  const save=async(e)=>{e.preventDefault();await api('/transactions',{method:'POST',body:JSON.stringify({...form,amount:Number(form.amount)})});setModal(false);await reload();notify('Transação registrada')};
  const toggle=async(t)=>{await api(`/transactions/${t.id}`,{method:'PUT',body:JSON.stringify({status:t.status==='paid'?'pending':'paid'})});await reload()};
  const remove=async(t)=>{
    if(!confirm(`Excluir a transação "${t.description}"?`))return;
    await api(`/transactions/${t.id}`,{method:'DELETE'});
    await reload();
    notify('Transação excluída');
  };
  const charge=t=>{
    const patient=patients.find(p=>p.id===t.patientId);
    const phone=String(patient?.phone||'').replace(/\D/g,'');
    if(!phone){notify('Paciente sem telefone cadastrado');return}
    const pix=profile?.pixKey?` Chave PIX: ${profile.pixKey}.`:'';
    const message=`Olá, ${t.patientName||patient?.name||'paciente'}! Lembramos que há um valor pendente de ${money(t.amount)} referente a ${t.description}.${pix} Por favor, confirme o pagamento.`;
    window.open(`https://wa.me/55${phone}?text=${encodeURIComponent(message)}`,'_blank','noopener,noreferrer');
  };
  const copyPix=async()=>{
    if(!profile?.pixKey){notify('Cadastre sua chave PIX no perfil');return}
    await navigator.clipboard.writeText(profile.pixKey);
    notify('Chave PIX copiada');
  };
  const printReceipt=t=>{
    const win=window.open('', '_blank', 'width=760,height=720');
    if(!win){notify('Permita pop-ups para imprimir o recibo');return}
    const safeId=escapeHtml(t.id);
    const safePatient=escapeHtml(t.patientName||'Paciente');
    const safeDescription=escapeHtml(t.description);
    const safeDate=escapeHtml(dateLabel(t.date));
    const safeMethod=escapeHtml(t.paymentMethod||'Não informada');
    const safeAmount=escapeHtml(money(t.amount));
    const safeProfessional=escapeHtml(profile?.fullName||'Profissional');
    const safeCrefito=escapeHtml(profile?.crefito||'');
    win.document.write(`<html><head><title>Recibo ${safeId}</title><style>body{font-family:Arial,sans-serif;color:#302b3d;padding:48px}.brand{color:#6740dc;font-size:22px;font-weight:bold}.line{border-top:2px solid #6740dc;margin:20px 0}.row{display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #eee}.total{font-size:24px;color:#6740dc;font-weight:bold}.small{color:#777;font-size:12px}@media print{button{display:none}}</style></head><body><div class="brand">DEVCORE TECNOLOGIA</div><p class="small">Recibo de pagamento • ${safeId}</p><div class="line"></div><div class="row"><span>Paciente</span><strong>${safePatient}</strong></div><div class="row"><span>Descrição</span><strong>${safeDescription}</strong></div><div class="row"><span>Data</span><strong>${safeDate}</strong></div><div class="row"><span>Forma de pagamento</span><strong>${safeMethod}</strong></div><div class="row"><span>Valor recebido</span><strong class="total">${safeAmount}</strong></div><p class="small">Recebido por ${safeProfessional} • ${safeCrefito}</p><button onclick="window.print()">Imprimir recibo</button></body></html>`);
    win.document.close();
  };
  return <div className="content">
    <div className="page-title"><div><h2>Financeiro</h2><p>Controle receitas, despesas e pagamentos.</p></div><button className="primary" onClick={()=>setModal(true)}><Plus size={18}/> Nova transação</button></div>
    <section className="stats-grid finance-stats"><StatCard label="Receitas" value={money(income)} detail="pagamentos recebidos" icon={ArrowUpRight} tone="green"/><StatCard label="Despesas" value={money(expense)} detail="custos do período" icon={ArrowDownRight} tone="orange"/><StatCard label="Saldo" value={money(income-expense)} detail="resultado atual" icon={WalletCards} tone="purple"/></section>
    <section className="pix-panel card"><div className="pix-icon"><CreditCard/></div><div><span>CHAVE PIX CADASTRADA</span><strong>{profile?.pixKey||'Não cadastrada'}</strong></div><button className="secondary" onClick={copyPix}><Copy size={15}/> Copiar chave</button></section>
    <div className="card table-card"><div className="table-toolbar"><h3>Movimentações recentes</h3><span>{transactions.length} registros</span></div><div className="table-scroll"><table><thead><tr><th>Descrição</th><th>Data</th><th>Tipo</th><th>Status</th><th>Valor</th><th></th></tr></thead><tbody>{transactions.map(t=><tr key={t.id}><td><strong>{t.description}</strong><span>{t.patientName||'Despesas gerais'}</span></td><td>{dateLabel(t.date)}</td><td><span className={`type ${t.type}`}>{t.type==='income'?'Receita':'Despesa'}</span></td><td><span className={`status ${t.status}`}>{t.status==='paid'?'Pago':'Pendente'}</span></td><td className={t.type==='income'?'positive':'negative'}>{t.type==='income'?'+':'-'} {money(t.amount)}</td><td><button className="row-action" onClick={()=>toggle(t)}>{t.status==='paid'?'Marcar pendente':'Marcar pago'}</button>{t.status==='pending'&&t.type==='income'&&<button className="row-action whatsapp" onClick={()=>charge(t)}><MessageCircle size={14}/> Cobrar</button>}{t.status==='paid'&&t.type==='income'&&<button className="row-action" onClick={()=>setReceipt(t)}><Printer size={14}/> Recibo</button>}<button className="row-action danger" onClick={()=>remove(t)} aria-label={`Excluir ${t.description}`}><Trash2 size={14}/></button></td></tr>)}</tbody></table></div></div>
    {modal&&<div className="modal-backdrop"><form className="modal small" onSubmit={save}><div className="modal-head"><div><h3>Nova transação</h3><p>Registre uma entrada ou saída</p></div><button type="button" onClick={()=>setModal(false)}><X/></button></div><div className="form-grid"><label className="full">Descrição<input required value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><label>Valor<input required type="number" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/></label><label>Tipo<select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option value="income">Receita</option><option value="expense">Despesa</option></select></label><label>Data<input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></label><label>Status<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="paid">Pago</option><option value="pending">Pendente</option></select></label><label className="full">Forma de pagamento<select value={form.paymentMethod} onChange={e=>setForm({...form,paymentMethod:e.target.value})}><option>PIX</option><option>Dinheiro</option><option>Cartão de crédito</option><option>Cartão de débito</option><option>Transferência</option></select></label></div><div className="modal-actions"><button type="button" className="secondary" onClick={()=>setModal(false)}>Cancelar</button><button className="primary"><Check size={18}/> Registrar</button></div></form></div>}
    {receipt&&<div className="modal-backdrop"><div className="modal receipt-modal"><div className="modal-head"><div><h3>Recibo de pagamento</h3><p>Confirme os dados antes de imprimir</p></div><button onClick={()=>setReceipt(null)}><X/></button></div><div className="receipt-preview"><div className="receipt-brand">DEVCORE TECNOLOGIA</div><span>RECIBO #{receipt.id}</span><div className="receipt-row"><span>Paciente</span><strong>{receipt.patientName||'Paciente'}</strong></div><div className="receipt-row"><span>Descrição</span><strong>{receipt.description}</strong></div><div className="receipt-row"><span>Data</span><strong>{dateLabel(receipt.date)}</strong></div><div className="receipt-row"><span>Forma</span><strong>{receipt.paymentMethod||'Não informada'}</strong></div><div className="receipt-total"><span>Valor recebido</span><strong>{money(receipt.amount)}</strong></div><p>Recebido por {profile?.fullName||'Profissional'} • {profile?.crefito||''}</p></div><div className="modal-actions"><button className="secondary" onClick={()=>setReceipt(null)}>Fechar</button><button className="primary" onClick={()=>printReceipt(receipt)}><Printer size={18}/> Imprimir recibo</button></div></div></div>}
  </div>;
}

function Goals({ goals, reload, notify }) {
  const [modal,setModal]=useState(false);
  const [form,setForm]=useState({title:'',target:'',current:'0',period:'Dezembro 2026',color:'purple'});
  const save=async(e)=>{e.preventDefault();await api('/goals',{method:'POST',body:JSON.stringify({...form,target:Number(form.target),current:Number(form.current)})});setModal(false);await reload();notify('Meta criada')};
  const update=async(g,delta)=>{await api(`/goals/${g.id}`,{method:'PUT',body:JSON.stringify({current:Math.max(0,g.current+delta)})});await reload()};
  const remove=async(g)=>{
    if(!confirm(`Excluir a meta "${g.title}"?`))return;
    await api(`/goals/${g.id}`,{method:'DELETE'});
    await reload();
    notify('Meta excluída');
  };
  return <div className="content">
    <div className="page-title"><div><h2>Metas</h2><p>Acompanhe os objetivos da sua clínica.</p></div><button className="primary" onClick={()=>setModal(true)}><Plus size={18}/> Nova meta</button></div>
    <section className="goals-grid">{goals.map(g=>{const pct=Math.min(100,Math.round(g.current/g.target*100));return <div className={`card goal-card ${g.color}`} key={g.id}><div className="goal-top"><div className="goal-icon"><Target/></div><span>{g.period}</span></div><h3>{g.title}</h3><div className="goal-numbers"><strong>{g.target>1000?money(g.current):g.current}</strong><span>de {g.target>1000?money(g.target):g.target}</span></div><div className="progress huge"><i style={{width:`${pct}%`}}/></div><div className="goal-foot"><span>{pct}% concluído</span><div><button onClick={()=>update(g,-1)}>−</button><button onClick={()=>update(g,1)}>+</button><button className="goal-delete" onClick={()=>remove(g)} aria-label={`Excluir ${g.title}`}><Trash2 size={14}/></button></div></div></div>})}</section>
    {modal&&<div className="modal-backdrop"><form className="modal small" onSubmit={save}><div className="modal-head"><div><h3>Nova meta</h3><p>Defina um objetivo mensurável</p></div><button type="button" onClick={()=>setModal(false)}><X/></button></div><div className="form-grid"><label className="full">Título da meta<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label><label>Meta<input required type="number" value={form.target} onChange={e=>setForm({...form,target:e.target.value})}/></label><label>Atual<input type="number" value={form.current} onChange={e=>setForm({...form,current:e.target.value})}/></label><label className="full">Período<input value={form.period} onChange={e=>setForm({...form,period:e.target.value})}/></label></div><div className="modal-actions"><button type="button" className="secondary" onClick={()=>setModal(false)}>Cancelar</button><button className="primary"><Check size={18}/> Criar meta</button></div></form></div>}
  </div>;
}

function Schedule({ patients, appointments, profile, reload, notify }) {
  const slots=['08:00','09:00','10:00','11:00','14:00','15:00','16:00','17:00','18:00','19:00'];
  const [modal,setModal]=useState(false);
  const [month,setMonth]=useState(()=>new Date(new Date().getFullYear(),new Date().getMonth(),1));
  const [selectedDate,setSelectedDate]=useState(()=>new Date().toISOString().slice(0,10));
  const [form,setForm]=useState({patientId:'',date:new Date().toISOString().slice(0,10),time:'09:00',type:'Avaliação',status:'scheduled'});
  const toKey=date=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  const isWorkDay=date=>date.getDay()!==0;
  const occupiedFor=(date,time)=>appointments.find(a=>a.date===date&&a.time===time&&(a.status==='scheduled'||a.status==='confirmed'));
  const availableFor=date=>{
    const day=new Date(`${date}T12:00`);
    if(!isWorkDay(day))return 0;
    return slots.filter(time=>!occupiedFor(date,time)).length;
  };
  const monthPrefix=`${month.getFullYear()}-${String(month.getMonth()+1).padStart(2,'0')}`;
  const monthAppointments=appointments.filter(a=>a.date.startsWith(monthPrefix)&&a.status!=='cancelled');
  const selectedAppointments=appointments.filter(a=>a.date===selectedDate&&a.status!=='cancelled').sort((a,b)=>a.time.localeCompare(b.time));
  const selectedDay=new Date(`${selectedDate}T12:00`);
  const selectedClosed=!isWorkDay(selectedDay);
  const daysInMonth=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
  const leadingDays=(new Date(month.getFullYear(),month.getMonth(),1).getDay()+6)%7;
  const cells=Array.from({length:42},(_,index)=>{
    const day=index-leadingDays+1;
    return day>=1&&day<=daysInMonth?new Date(month.getFullYear(),month.getMonth(),day):null;
  });
  const changeMonth=delta=>{
    const next=new Date(month.getFullYear(),month.getMonth()+delta,1);
    setMonth(next);
    setSelectedDate(toKey(next));
  };
  const openModal=(date=selectedDate,time='09:00')=>{
    setForm({patientId:'',date,time,type:'Avaliação',status:'scheduled'});
    setModal(true);
  };
  const save=async(e)=>{
    e.preventDefault();
    const patient=patients.find(p=>p.id===form.patientId);
    await api('/appointments',{method:'POST',body:JSON.stringify({...form,patientName:patient?.name||'Paciente'})});
    setModal(false);
    await reload();
    notify('Agendamento criado');
  };
  const updateStatus=async(a,status)=>{await api(`/appointments/${a.id}`,{method:'PUT',body:JSON.stringify({status})});await reload();notify(status==='confirmed'?'Atendimento confirmado':'Status atualizado')};
  const sendWhatsApp=a=>{
    const patient=patients.find(p=>p.id===a.patientId);
    const phone=String(patient?.phone||'').replace(/\D/g,'');
    if(!phone){notify('Paciente sem telefone cadastrado');return}
    const message=`Olá, ${a.patientName}! Lembrando do seu atendimento com ${profile?.fullName||'a sua fisioterapeuta'} em ${dateLabel(a.date)} às ${a.time}. Por favor, confirme sua presença.`;
    window.open(`https://wa.me/55${phone}?text=${encodeURIComponent(message)}`,'_blank','noopener,noreferrer');
  };
  const remove=async(a)=>{if(confirm(`Cancelar o atendimento de ${a.patientName}?`)){await updateStatus(a,'cancelled');notify('Agendamento cancelado')}};
  return <div className="content">
    <div className="page-title"><div><h2>Agenda mensal</h2><p>Visualize horários ocupados e disponíveis durante o mês.</p></div><button className="primary" onClick={()=>openModal()}><Plus size={18}/> Novo agendamento</button></div>
    <section className="schedule-layout">
      <div className="card calendar-card">
        <div className="calendar-head"><button onClick={()=>changeMonth(-1)} aria-label="Mês anterior"><ChevronLeft/></button><h3>{month.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</h3><button onClick={()=>changeMonth(1)} aria-label="Próximo mês"><ChevronRight/></button></div>
        <div className="calendar-weekdays">{['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(day=><span key={day}>{day}</span>)}</div>
        <div className="calendar-grid">{cells.map((date,index)=>{
          if(!date)return <div className="calendar-day empty" key={`empty-${index}`}/>;
          const key=toKey(date);
          const available=availableFor(key);
          const occupied=appointments.filter(a=>a.date===key&&a.status!=='cancelled').length;
          const closed=!isWorkDay(date);
          return <button key={key} className={`calendar-day ${selectedDate===key?'selected':''} ${closed?'closed':''}`} onClick={()=>setSelectedDate(key)}>
            <strong>{date.getDate()}</strong>
            {!closed&&<span className={available?'available':'full'}>{available?`${available} livres`:`Lotado (${occupied})`}</span>}
            {closed&&<span>Fechado</span>}
          </button>;
        })}</div>
        <div className="calendar-legend"><span><i className="legend-available"/>Horário disponível</span><span><i className="legend-occupied"/>Horário ocupado</span></div>
      </div>
      <div className="card day-slots">
        <div className="day-slots-head"><div><h3>{selectedDay.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})}</h3><p>{selectedAppointments.length} atendimento(s) neste dia</p></div><button className="secondary" onClick={()=>openModal(selectedDate)} disabled={selectedClosed}>Agendar</button></div>
        {selectedClosed?<div className="closed-day"><CalendarDays/><strong>Dia fechado</strong><span>Não há atendimentos aos domingos.</span></div>:<div className="slot-list">{slots.map(time=>{
          const appointment=occupiedFor(selectedDate,time);
          return <div className={`slot-row ${appointment?'occupied':'available'}`} key={time}>
            <strong>{time}</strong>
            <span>{appointment?appointment.patientName:'Disponível'}</span>
            {appointment?<div className="slot-buttons">
              {appointment.status==='scheduled'&&<button className="slot-action confirm" onClick={()=>updateStatus(appointment,'confirmed')} aria-label="Confirmar atendimento"><Check size={14}/></button>}
              {(appointment.status==='scheduled'||appointment.status==='confirmed')&&<button className="slot-action done" onClick={()=>updateStatus(appointment,'done')} aria-label="Marcar como concluído"><ClipboardCheck size={14}/></button>}
              <button className="slot-action whatsapp" onClick={()=>sendWhatsApp(appointment)} aria-label="Enviar lembrete no WhatsApp"><MessageCircle size={14}/></button>
              <button className="slot-action" onClick={()=>remove(appointment)} aria-label="Cancelar horário"><Trash2 size={14}/></button>
            </div>:<button className="slot-action" onClick={()=>openModal(selectedDate,time)} aria-label={`Agendar às ${time}`}><Plus size={14}/></button>}
          </div>;
        })}</div>}
      </div>
    </section>
    <section className="schedule-summary">
      <div className="card"><span>Atendimentos no mês</span><strong>{monthAppointments.length}</strong></div>
      <div className="card"><span>Horários disponíveis</span><strong>{Array.from({length:daysInMonth},(_,i)=>toKey(new Date(month.getFullYear(),month.getMonth(),i+1))).reduce((total,date)=>total+availableFor(date),0)}</strong></div>
      <div className="card"><span>Horários ocupados</span><strong>{monthAppointments.length}</strong></div>
    </section>
    {modal&&<div className="modal-backdrop"><form className="modal small" onSubmit={save}><div className="modal-head"><div><h3>Novo agendamento</h3><p>Selecione o paciente e o horário</p></div><button type="button" onClick={()=>setModal(false)}><X/></button></div><div className="form-grid"><label className="full">Paciente<select required value={form.patientId} onChange={e=>setForm({...form,patientId:e.target.value})}><option value="">Selecione...</option>{patients.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>Data<input required type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></label><label>Horário<select required value={form.time} onChange={e=>setForm({...form,time:e.target.value})}>{slots.map(time=><option key={time} value={time} disabled={Boolean(occupiedFor(form.date,time))}>{time}{occupiedFor(form.date,time)?' - ocupado':''}</option>)}</select></label><label className="full">Tipo<select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option>Avaliação</option><option>Sessão</option><option>Retorno</option><option>Reavaliação</option></select></label></div><div className="modal-actions"><button type="button" className="secondary" onClick={()=>setModal(false)}>Cancelar</button><button className="primary"><Check size={18}/> Agendar</button></div></form></div>}
  </div>;
}

function Records({ patients, records, reload, notify }) {
  const [modal,setModal]=useState(false);
  const [editing,setEditing]=useState(null);
  const [form,setForm]=useState({patientId:'',date:new Date().toISOString().slice(0,10),complaint:'',history:'',painScale:'0',rom:'',strength:'',tests:'',goals:'',plan:'',procedure:'',evolution:''});
  const open=(record=null)=>{
    setEditing(record);
    setForm(record?{...record}: {patientId:'',date:new Date().toISOString().slice(0,10),complaint:'',history:'',painScale:'0',rom:'',strength:'',tests:'',goals:'',plan:'',procedure:'',evolution:''});
    setModal(true);
  };
  const save=async(e)=>{
    e.preventDefault();
    const patient=patients.find(p=>p.id===form.patientId);
    const payload={...form,painScale:Number(form.painScale),patientName:patient?.name||editing?.patientName||'Paciente'};
    await api(editing?`/records/${editing.id}`:'/records',{method:editing?'PUT':'POST',body:JSON.stringify(payload)});
    setModal(false);
    await reload();
    notify(editing?'Prontuário atualizado':'Prontuário registrado');
  };
  const remove=async(r)=>{if(confirm(`Excluir o registro de ${r.patientName}?`)){await api(`/records/${r.id}`,{method:'DELETE'});await reload();notify('Registro excluído')}};
  return <div className="content">
    <div className="page-title"><div><h2>Prontuários fisioterapêuticos</h2><p>Avaliação, evolução, objetivos e plano terapêutico.</p></div><button className="primary" onClick={()=>open()}><Plus size={18}/> Novo registro</button></div>
    <section className="records-grid">{records.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(r=><article className="card record-card" key={r.id}>
      <div className="record-head"><div className="record-icon"><Stethoscope/></div><div><h3>{r.patientName}</h3><span>{dateLabel(r.date)}</span></div><div className="record-actions"><button onClick={()=>open(r)} aria-label="Editar prontuário"><ClipboardList size={15}/></button><button onClick={()=>remove(r)} aria-label="Excluir prontuário"><Trash2 size={15}/></button></div></div>
      <div className="record-field"><span>Queixa principal</span><p>{r.complaint}</p></div>
      <div className="record-field"><span>História clínica</span><p>{r.history||'Não informada'}</p></div>
      <div className="record-metrics"><div><span>Dor</span><strong>{r.painScale}/10</strong></div><div><span>Amplitude</span><strong>{r.rom||'—'}</strong></div><div><span>Força</span><strong>{r.strength||'—'}</strong></div></div>
      <div className="record-field"><span>Testes</span><p>{r.tests||'Não informado'}</p></div>
      <div className="record-field"><span>Objetivos</span><p>{r.goals||'Não informado'}</p></div>
      <div className="record-field"><span>Plano terapêutico</span><p>{r.plan||'Não informado'}</p></div>
      <div className="record-field"><span>Conduta aplicada</span><p>{r.procedure}</p></div>
      <div className="record-field"><span>Evolução</span><p>{r.evolution}</p></div>
      <div className="record-audit"><ShieldCheck size={14}/> {r.audit?.length||0} alteração(ões) • Última: {r.audit?.length?new Date(r.audit[r.audit.length-1].at).toLocaleString('pt-BR'): 'Sem histórico'}</div>
    </article>)}</section>
    {modal&&<div className="modal-backdrop"><form className="modal record-modal" onSubmit={save}><div className="modal-head"><div><h3>{editing?'Editar prontuário':'Novo prontuário'}</h3><p>Avaliação fisioterapêutica completa</p></div><button type="button" onClick={()=>setModal(false)}><X/></button></div><div className="form-grid">
      <label className="full">Paciente<select required value={form.patientId||''} onChange={e=>setForm({...form,patientId:e.target.value})}><option value="">Selecione...</option>{patients.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label>Data do atendimento<input required type="date" value={form.date||''} onChange={e=>setForm({...form,date:e.target.value})}/></label><label>Escala de dor (0-10)<input type="number" min="0" max="10" value={form.painScale||0} onChange={e=>setForm({...form,painScale:e.target.value})}/></label>
      <label className="full">Queixa principal<textarea required value={form.complaint||''} onChange={e=>setForm({...form,complaint:e.target.value})}/></label><label className="full">História clínica<textarea value={form.history||''} onChange={e=>setForm({...form,history:e.target.value})}/></label>
      <label>Amplitude de movimento<input value={form.rom||''} onChange={e=>setForm({...form,rom:e.target.value})}/></label><label>Força muscular<input value={form.strength||''} onChange={e=>setForm({...form,strength:e.target.value})}/></label>
      <label className="full">Testes funcionais<textarea value={form.tests||''} onChange={e=>setForm({...form,tests:e.target.value})}/></label><label className="full">Objetivos terapêuticos<textarea value={form.goals||''} onChange={e=>setForm({...form,goals:e.target.value})}/></label>
      <label className="full">Plano terapêutico<textarea value={form.plan||''} onChange={e=>setForm({...form,plan:e.target.value})}/></label><label className="full">Conduta aplicada<textarea required value={form.procedure||''} onChange={e=>setForm({...form,procedure:e.target.value})}/></label><label className="full">Evolução<textarea required value={form.evolution||''} onChange={e=>setForm({...form,evolution:e.target.value})}/></label>
    </div><div className="modal-actions"><button type="button" className="secondary" onClick={()=>setModal(false)}>Cancelar</button><button className="primary"><Check size={18}/> Salvar prontuário</button></div></form></div>}
  </div>;
}

function Packages({ patients, packages, reload, notify }) {
  const [modal,setModal]=useState(false);
  const [form,setForm]=useState({patientId:'',name:'Plano de fisioterapia',totalSessions:'10',frequency:'2x por semana',startDate:new Date().toISOString().slice(0,10)});
  const save=async(e)=>{
    e.preventDefault();
    await api('/packages',{method:'POST',body:JSON.stringify({...form,totalSessions:Number(form.totalSessions)})});
    setModal(false);
    await reload();
    notify('Pacote criado e sessões recorrentes agendadas');
  };
  const consume=async(pkg)=>{
    const used=Math.min(Number(pkg.totalSessions),Number(pkg.usedSessions||0)+1);
    await api(`/packages/${pkg.id}`,{method:'PUT',body:JSON.stringify({usedSessions:used,status:used>=pkg.totalSessions?'completed':pkg.status})});
    await reload();
    notify('Sessão registrada no pacote');
  };
  return <div className="content">
    <div className="page-title"><div><h2>Pacotes de sessões</h2><p>Planos recorrentes, sessões realizadas e restantes.</p></div><button className="primary" onClick={()=>setModal(true)}><PackagePlus size={18}/> Novo pacote</button></div>
    <section className="packages-grid">{packages.map(pkg=>{
      const remaining=Math.max(0,pkg.totalSessions-pkg.usedSessions);
      const pct=Math.min(100,Math.round(pkg.usedSessions/pkg.totalSessions*100));
      return <article className="card package-card" key={pkg.id}>
        <div className="package-head"><div className="package-icon"><CalendarDays/></div><span className={`status ${pkg.status==='active'?'active':'paid'}`}>{pkg.status==='active'?'Ativo':'Concluído'}</span></div>
        <h3>{pkg.name}</h3><p>{pkg.patientName}</p>
        <div className="package-metrics"><div><span>Realizadas</span><strong>{pkg.usedSessions}</strong></div><div><span>Restantes</span><strong>{remaining}</strong></div><div><span>Total</span><strong>{pkg.totalSessions}</strong></div></div>
        <div className="progress huge"><i style={{width:`${pct}%`}}/></div>
        <div className="package-foot"><span>{pkg.frequency}</span><button onClick={()=>consume(pkg)} disabled={remaining===0}><Check size={15}/> Registrar sessão</button></div>
      </article>;
    })}</section>
    {modal&&<div className="modal-backdrop"><form className="modal small" onSubmit={save}><div className="modal-head"><div><h3>Novo pacote</h3><p>Cria sessões recorrentes na agenda</p></div><button type="button" onClick={()=>setModal(false)}><X/></button></div><div className="form-grid"><label className="full">Paciente<select required value={form.patientId} onChange={e=>setForm({...form,patientId:e.target.value})}><option value="">Selecione...</option>{patients.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label className="full">Nome do plano<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Total de sessões<input required type="number" min="1" value={form.totalSessions} onChange={e=>setForm({...form,totalSessions:e.target.value})}/></label><label>Frequência<select value={form.frequency} onChange={e=>setForm({...form,frequency:e.target.value})}><option>1x por semana</option><option>2x por semana</option><option>3x por semana</option></select></label><label className="full">Início<input required type="date" value={form.startDate} onChange={e=>setForm({...form,startDate:e.target.value})}/></label></div><div className="modal-actions"><button type="button" className="secondary" onClick={()=>setModal(false)}>Cancelar</button><button className="primary"><Check size={18}/> Criar pacote</button></div></form></div>}
  </div>;
}

function Exercises({ patients, exercises, reload, notify }) {
  const [modal,setModal]=useState(false);
  const [editing,setEditing]=useState(null);
  const [form,setForm]=useState({patientId:'',name:'',description:'',sets:'3',reps:'10 repetições',frequency:'Diariamente',notes:'',status:'active'});
  const open=(exercise=null)=>{
    setEditing(exercise);
    setForm(exercise?{...exercise}: {patientId:'',name:'',description:'',sets:'3',reps:'10 repetições',frequency:'Diariamente',notes:'',status:'active'});
    setModal(true);
  };
  const save=async(e)=>{
    e.preventDefault();
    const patient=patients.find(p=>p.id===form.patientId);
    const payload={...form,sets:Number(form.sets),patientName:patient?.name||editing?.patientName||'Paciente'};
    await api(editing?`/exercises/${editing.id}`:'/exercises',{method:editing?'PUT':'POST',body:JSON.stringify(payload)});
    setModal(false);
    await reload();
    notify(editing?'Exercício atualizado':'Exercício prescrito');
  };
  const remove=async(exercise)=>{if(confirm(`Excluir o exercício ${exercise.name}?`)){await api(`/exercises/${exercise.id}`,{method:'DELETE'});await reload();notify('Exercício excluído')}};
  return <div className="content">
    <div className="page-title"><div><h2>Prescrição de exercícios</h2><p>Plano domiciliar com séries, repetições e orientações.</p></div><button className="primary" onClick={()=>open()}><Dumbbell size={18}/> Prescrever exercício</button></div>
    <section className="exercise-grid">{exercises.map(exercise=><article className="card exercise-card" key={exercise.id}>
      <div className="exercise-head"><div className="exercise-icon"><Dumbbell/></div><span className={`status ${exercise.status==='active'?'active':'pending'}`}>{exercise.status==='active'?'Ativo':'Pausado'}</span></div>
      <h3>{exercise.name}</h3><p className="exercise-patient">{exercise.patientName}</p>
      <p className="exercise-description">{exercise.description}</p>
      <div className="exercise-metrics"><div><span>Séries</span><strong>{exercise.sets}</strong></div><div><span>Repetições</span><strong>{exercise.reps}</strong></div><div><span>Frequência</span><strong>{exercise.frequency}</strong></div></div>
      {exercise.notes&&<div className="exercise-note"><strong>Orientação:</strong> {exercise.notes}</div>}
      {exercise.completedCount>0&&<div className="exercise-completed"><ClipboardCheck size={14}/> {exercise.completedCount} realização(ões) registradas</div>}
      <div className="exercise-actions"><button onClick={()=>open(exercise)}>Editar</button><button className="danger" onClick={()=>remove(exercise)}><Trash2 size={15}/></button></div>
    </article>)}</section>
    {modal&&<div className="modal-backdrop"><form className="modal" onSubmit={save}><div className="modal-head"><div><h3>{editing?'Editar exercício':'Prescrever exercício'}</h3><p>Monte o plano domiciliar do paciente</p></div><button type="button" onClick={()=>setModal(false)}><X/></button></div><div className="form-grid">
      <label className="full">Paciente<select required value={form.patientId||''} onChange={e=>setForm({...form,patientId:e.target.value})}><option value="">Selecione...</option>{patients.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label className="full">Nome do exercício<input required value={form.name||''} onChange={e=>setForm({...form,name:e.target.value})}/></label>
      <label className="full">Descrição<textarea required value={form.description||''} onChange={e=>setForm({...form,description:e.target.value})}/></label>
      <label>Séries<input type="number" min="1" value={form.sets||3} onChange={e=>setForm({...form,sets:e.target.value})}/></label><label>Repetições<input value={form.reps||''} onChange={e=>setForm({...form,reps:e.target.value})}/></label>
      <label>Frequência<input value={form.frequency||''} onChange={e=>setForm({...form,frequency:e.target.value})}/></label><label>Status<select value={form.status||'active'} onChange={e=>setForm({...form,status:e.target.value})}><option value="active">Ativo</option><option value="paused">Pausado</option></select></label>
      <label className="full">Orientações<textarea value={form.notes||''} onChange={e=>setForm({...form,notes:e.target.value})}/></label>
    </div><div className="modal-actions"><button type="button" className="secondary" onClick={()=>setModal(false)}>Cancelar</button><button className="primary"><Check size={18}/> Salvar prescrição</button></div></form></div>}
  </div>;
}

function Consents({ patients, consents, reload, notify }) {
  const [patientId,setPatientId]=useState('');
  const [accepted,setAccepted]=useState(false);
  const selected=consents.filter(c=>c.patientId===patientId);
  const save=async(e)=>{
    e.preventDefault();
    const patient=patients.find(p=>p.id===patientId);
    await api('/consents',{method:'POST',body:JSON.stringify({patientId,patientName:patient?.name||'Paciente',type:'Consentimento LGPD',accepted})});
    setAccepted(false);
    await reload();
    notify('Consentimento registrado');
  };
  const revoke=async(consent)=>{
    if(!confirm('Revogar este consentimento?'))return;
    await api(`/consents/${consent.id}`,{method:'DELETE'});
    await reload();
    notify('Consentimento revogado');
  };
  return <div className="content">
    <div className="page-title"><div><h2>Consentimentos LGPD</h2><p>Autorização de dados pessoais e registros clínicos.</p></div></div>
    <section className="consent-layout">
      <div className="card consent-form"><div className="profile-section-title"><ShieldCheck/><div><h3>Registrar consentimento</h3><p>Selecione o paciente e confirme a autorização</p></div></div><form onSubmit={save}><label>Paciente<select required value={patientId} onChange={e=>setPatientId(e.target.value)}><option value="">Selecione...</option>{patients.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><div className="consent-text"><strong>Termo de consentimento</strong><p>Autorizo o tratamento dos meus dados pessoais e dados de saúde para fins de atendimento fisioterapêutico, agendamento, prontuário, comunicação e gestão financeira, conforme a LGPD.</p></div><label className="consent-check"><input type="checkbox" required checked={accepted} onChange={e=>setAccepted(e.target.checked)}/> Li e concordo com o termo</label><button className="primary"><FileCheck2 size={18}/> Registrar consentimento</button></form></div>
      <div className="card consent-history"><div className="profile-section-title"><FileCheck2/><div><h3>Histórico</h3><p>Autorizações registradas</p></div></div>{selected.length?selected.map(c=><div className="consent-item" key={c.id}><div><strong>{c.patientName}</strong><span>{c.type}</span></div><time>{new Date(c.acceptedAt).toLocaleString('pt-BR')}</time><button className="row-action danger" onClick={()=>revoke(c)}>Revogar</button></div>):<div className="empty-state">Selecione um paciente para visualizar o histórico.</div>}</div>
    </section>
  </div>;
}

function Reports({ patients, appointments, transactions, packages, goals }) {
  const income=transactions.filter(t=>t.type==='income'&&t.status==='paid').reduce((s,t)=>s+t.amount,0);
  const expenses=transactions.filter(t=>t.type==='expense'&&t.status==='paid').reduce((s,t)=>s+t.amount,0);
  const paidTransactions=transactions.filter(t=>t.type==='income'&&t.status==='paid');
  const completed=appointments.filter(a=>a.status==='done').length;
  const cancelled=appointments.filter(a=>a.status==='cancelled').length;
  const totalAppointments=completed+cancelled+appointments.filter(a=>a.status==='scheduled'||a.status==='confirmed').length;
  const attendance=totalAppointments?Math.round(completed/totalAppointments*100):0;
  const averageTicket=paidTransactions.length?income/paidTransactions.length:0;
  const activePackages=packages.filter(p=>p.status==='active').length;
  const exportCsv=()=>{
    const rows=[
      ['RELATÓRIO DEVCORE CRM'],
      ['Gerado em',new Date().toLocaleString('pt-BR')],
      [],
      ['Indicador','Valor'],
      ['Pacientes ativos',patients.filter(p=>p.status==='active').length],
      ['Receita recebida',income],
      ['Despesas',expenses],
      ['Saldo',income-expenses],
      ['Taxa de comparecimento',`${attendance}%`],
      ['Atendimentos concluídos',completed],
      ['Cancelamentos',cancelled],
      ['Ticket médio',averageTicket],
      ['Pacotes ativos',activePackages],
      [],
      ['Paciente','Telefone','Diagnóstico','Status'],
      ...patients.map(p=>[p.name,p.phone,p.diagnosis,p.status==='active'?'Ativo':'Inativo'])
    ];
    const csv=rows.map(row=>row.map(value=>`"${String(value??'').replaceAll('"','""')}"`).join(';')).join('\n');
    const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;
    link.download='relatorio-devcore-crm.csv';
    link.click();
    URL.revokeObjectURL(url);
  };
  return <div className="content">
    <div className="page-title"><div><h2>Relatórios</h2><p>Indicadores clínicos e financeiros para decisões mais rápidas.</p></div><button className="primary" onClick={exportCsv}><Download size={18}/> Exportar CSV</button></div>
    <section className="stats-grid report-stats">
      <StatCard label="Pacientes ativos" value={patients.filter(p=>p.status==='active').length} detail="em tratamento" icon={Users} tone="purple"/>
      <StatCard label="Comparecimento" value={`${attendance}%`} detail="atendimentos concluídos" icon={CalendarCheck} tone="green"/>
      <StatCard label="Receita recebida" value={money(income)} detail="pagamentos confirmados" icon={TrendingUp} tone="blue"/>
      <StatCard label="Ticket médio" value={money(averageTicket)} detail="por pagamento recebido" icon={WalletCards} tone="orange"/>
    </section>
    <section className="report-grid">
      <div className="card report-card"><div className="profile-section-title"><BarChart3/><div><h3>Operação da clínica</h3><p>Agenda e pacientes</p></div></div><div className="report-lines"><div><span>Atendimentos concluídos</span><strong>{completed}</strong></div><div><span>Cancelamentos</span><strong>{cancelled}</strong></div><div><span>Pacotes ativos</span><strong>{activePackages}</strong></div><div><span>Novos pacientes</span><strong>{patients.length}</strong></div></div></div>
      <div className="card report-card"><div className="profile-section-title"><WalletCards/><div><h3>Resumo financeiro</h3><p>Movimentações registradas</p></div></div><div className="report-lines"><div><span>Receitas</span><strong>{money(income)}</strong></div><div><span>Despesas</span><strong>{money(expenses)}</strong></div><div><span>Saldo</span><strong>{money(income-expenses)}</strong></div><div><span>Pendências</span><strong>{money(transactions.filter(t=>t.type==='income'&&t.status==='pending').reduce((s,t)=>s+t.amount,0))}</strong></div></div></div>
      <div className="card report-card report-goals"><div className="profile-section-title"><Target/><div><h3>Metas em andamento</h3><p>Progresso atual</p></div></div>{goals.map(g=>{const pct=Math.min(100,Math.round(g.current/g.target*100));return <div className="goal-mini" key={g.id}><div><strong>{g.title}</strong><span>{pct}%</span></div><div className="progress"><i style={{width:`${pct}%`}}/></div></div>})}</div>
    </section>
  </div>;
}

function Profile({ profile, reload, notify }) {
  const [editing,setEditing]=useState(false);
  const [form,setForm]=useState(profile);
  const [passwords,setPasswords]=useState({currentPassword:'',newPassword:'',confirm:''});
  const [passwordError,setPasswordError]=useState('');
  useEffect(()=>setForm(profile),[profile]);
  const save=async(e)=>{
    e.preventDefault();
    await api('/profile',{method:'PUT',body:JSON.stringify(form)});
    setEditing(false);
    await reload();
    notify('Perfil atualizado');
  };
  const changePassword=async(e)=>{
    e.preventDefault();
    setPasswordError('');
    if(passwords.newPassword!==passwords.confirm){
      setPasswordError('A confirmação da nova senha não corresponde.');
      return;
    }
    try{
      await api('/account/password',{method:'PUT',body:JSON.stringify({currentPassword:passwords.currentPassword,newPassword:passwords.newPassword})});
      setPasswords({currentPassword:'',newPassword:'',confirm:''});
      notify('Senha alterada com sucesso');
    }catch(error){
      setPasswordError(error.message);
    }
  };
  return <div className="content">
    <div className="page-title"><div><h2>Meu perfil</h2><p>Informações pessoais, profissionais e segurança da conta.</p></div><button className="primary" onClick={()=>setEditing(true)}><UserRound size={18}/> Editar perfil</button></div>
    <section className="profile-hero card">
      <div className="profile-avatar">{profile.fullName.split(' ').map(n=>n[0]).slice(0,2).join('')}</div>
      <div><span>FISIOTERAPEUTA</span><h3>{profile.fullName}</h3><p>{profile.specialty}</p></div>
      <div className="profile-status"><i/>Perfil ativo</div>
    </section>
    <section className="profile-grid">
      <div className="card profile-info">
        <div className="profile-section-title"><UserRound/><div><h3>Informações pessoais</h3><p>Dados de contato e identificação</p></div></div>
        <dl><div><dt>Nome completo</dt><dd>{profile.fullName}</dd></div><div><dt>E-mail</dt><dd>{profile.email}</dd></div><div><dt>Telefone</dt><dd>{profile.phone}</dd></div><div><dt>Data de nascimento</dt><dd>{dateLabel(profile.birthDate)}</dd></div><div><dt>Endereço</dt><dd>{profile.address}</dd></div></dl>
      </div>
      <div className="card profile-info">
        <div className="profile-section-title"><ShieldCheck/><div><h3>Informações profissionais</h3><p>Registro e atuação clínica</p></div></div>
        <dl><div><dt>Formação</dt><dd>{profile.degree}</dd></div><div><dt>CREFITO</dt><dd>{profile.crefito}</dd></div><div><dt>Especialidade</dt><dd>{profile.specialty}</dd></div><div><dt>Clínica</dt><dd>{profile.clinic}</dd></div></dl>
        <div className="profile-bio"><span>Sobre você</span><p>{profile.bio}</p></div>
      </div>
      <div className="card password-card">
        <div className="profile-section-title"><KeyRound/><div><h3>Alterar senha</h3><p>Proteja o acesso ao seu CRM</p></div></div>
        <form onSubmit={changePassword}>
          <label>Senha atual<input type="password" required value={passwords.currentPassword} onChange={e=>setPasswords({...passwords,currentPassword:e.target.value})}/></label>
          <label>Nova senha<input type="password" required minLength="6" value={passwords.newPassword} onChange={e=>setPasswords({...passwords,newPassword:e.target.value})}/></label>
          <label>Confirmar nova senha<input type="password" required minLength="6" value={passwords.confirm} onChange={e=>setPasswords({...passwords,confirm:e.target.value})}/></label>
          {passwordError&&<div className="password-error">{passwordError}</div>}
          <button className="primary"><KeyRound size={17}/> Alterar senha</button>
        </form>
      </div>
    </section>
    {editing&&<div className="modal-backdrop"><form className="modal" onSubmit={save}><div className="modal-head"><div><h3>Editar perfil</h3><p>Atualize suas informações pessoais e profissionais</p></div><button type="button" onClick={()=>setEditing(false)}><X/></button></div><div className="form-grid">
      <label>Nome completo<input required value={form.fullName||''} onChange={e=>setForm({...form,fullName:e.target.value})}/></label><label>E-mail<input required type="email" value={form.email||''} onChange={e=>setForm({...form,email:e.target.value})}/></label>
      <label>Telefone<input value={form.phone||''} onChange={e=>setForm({...form,phone:e.target.value})}/></label><label>Data de nascimento<input type="date" value={form.birthDate||''} onChange={e=>setForm({...form,birthDate:e.target.value})}/></label>
      <label>Chave PIX<input value={form.pixKey||''} onChange={e=>setForm({...form,pixKey:e.target.value})}/></label><label>Nome para PIX<input value={form.pixName||''} onChange={e=>setForm({...form,pixName:e.target.value})}/></label>
      <label>CREFITO<input value={form.crefito||''} onChange={e=>setForm({...form,crefito:e.target.value})}/></label><label>Formação<input value={form.degree||''} onChange={e=>setForm({...form,degree:e.target.value})}/></label>
      <label className="full">Especialidade<input value={form.specialty||''} onChange={e=>setForm({...form,specialty:e.target.value})}/></label><label>Clínica<input value={form.clinic||''} onChange={e=>setForm({...form,clinic:e.target.value})}/></label><label>Endereço<input value={form.address||''} onChange={e=>setForm({...form,address:e.target.value})}/></label>
      <label className="full">Sobre você<textarea value={form.bio||''} onChange={e=>setForm({...form,bio:e.target.value})}/></label>
    </div><div className="modal-actions"><button type="button" className="secondary" onClick={()=>setEditing(false)}>Cancelar</button><button className="primary"><Check size={18}/> Salvar perfil</button></div></form></div>}
  </div>;
}

function Login({ onLogin }) {
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [show,setShow]=useState(false);
  const [error,setError]=useState('');
  const submit=async e=>{
    e.preventDefault();
    setError('');
    try{
      const response=await api('/login',{method:'POST',body:JSON.stringify({email,password})});
      sessionStorage.setItem('devcore-crm-token',response.token);
      onLogin();
    }catch(error){
      setError(error.message);
    }
  };
  return <div className="login-page">
    <div className="login-art"><div className="login-logo"><img src="/devcore-symbol.png" alt="DevCore Tecnologia"/></div><div className="login-art-copy"><span>DEVCORE TECNOLOGIA</span><h1>Tecnologia que funciona.<br/><em>Experiência que encanta.</em></h1><p>Transformamos processos complexos em soluções simples, inteligentes e feitas para impulsionar o cuidado.</p><div className="login-features"><span>Design moderno</span><span>Segurança</span><span>Performance</span></div></div><div className="login-orbs"><i/><i/><i/></div></div>
    <div className="login-panel"><form className="login-form" onSubmit={submit}><div className="login-mobile-logo"><img src="/devcore-symbol.png" alt="DevCore"/></div><span className="login-eyebrow">BEM-VINDO(A)</span><h2>Entre na sua conta</h2><p>Acesse o seu CRM.</p>
      <label>E-mail<div className="login-input"><Mail size={18}/><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="seu@email.com"/></div></label>
      <label>Senha<div className="login-input"><LockKeyhole size={18}/><input type={show?'text':'password'} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Digite sua senha"/><button type="button" onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>
      {error&&<div className="login-error">{error}</div>}
      <button className="login-submit">Entrar no CRM <ChevronRight size={18}/></button>
    </form></div>
  </div>;
}

function App() {
  const [page,setPage]=useState('dashboard');
  const [open,setOpen]=useState(false);
  const [authenticated,setAuthenticated]=useState(()=>Boolean(sessionStorage.getItem('devcore-crm-token')));
  const [entering,setEntering]=useState(false);
  const [patients,setPatients]=useState([]);
  const [transactions,setTransactions]=useState([]);
  const [goals,setGoals]=useState([]);
  const [appointments,setAppointments]=useState([]);
  const [records,setRecords]=useState([]);
  const [packages,setPackages]=useState([]);
  const [consents,setConsents]=useState([]);
  const [exercises,setExercises]=useState([]);
  const [profile,setProfile]=useState(null);
  const [toast,setToast]=useState('');
  const reload=async()=>{const [p,t,g,a,r,k,c,e,pr]=await Promise.all([api('/patients'),api('/transactions'),api('/goals'),api('/appointments'),api('/records'),api('/packages'),api('/consents'),api('/exercises'),api('/profile')]);setPatients(p);setTransactions(t);setGoals(g);setAppointments(a);setRecords(r);setPackages(k);setConsents(c);setExercises(e);setProfile(pr)};
  useEffect(()=>{if(authenticated)reload().catch(error=>{
    if(error.status===401){
      sessionStorage.removeItem('devcore-crm-token');
      setProfile(null);
      setAuthenticated(false);
      setEntering(false);
      return;
    }
    setToast('Erro ao conectar com o servidor');
  })},[authenticated]);
  useEffect(()=>{
    if(!entering||!profile)return;
    const timer=window.setTimeout(()=>setEntering(false),1900);
    return ()=>window.clearTimeout(timer);
  },[entering,profile]);
  useEffect(()=>{
    const handleShortcut=e=>{
      if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='q'){
        e.preventDefault();
        logout();
      }
    };
    window.addEventListener('keydown',handleShortcut);
    return ()=>window.removeEventListener('keydown',handleShortcut);
  },[authenticated]);
  useEffect(()=>{if(toast){const timer=setTimeout(()=>setToast(''),3000);return()=>clearTimeout(timer)}},[toast]);
  const logout=async()=>{try{await api('/logout',{method:'POST'})}finally{sessionStorage.removeItem('devcore-crm-token');setAuthenticated(false);setOpen(false)}};
  const handleLogin=()=>{
    setEntering(true);
    setAuthenticated(true);
  };
  const titles={dashboard:['Visão geral','Acompanhe os principais indicadores'],patients:['Pacientes','Cadastros e tratamentos'],schedule:['Agenda','Atendimentos e horários'],records:['Prontuários','Histórico clínico'],packages:['Pacotes','Sessões recorrentes'],exercises:['Exercícios','Plano domiciliar'],consents:['LGPD','Consentimentos'],financial:['Financeiro','Receitas e despesas'],reports:['Relatórios','Indicadores da clínica'],goals:['Metas','Objetivos da clínica'],profile:['Perfil','Suas informações pessoais e profissionais']};
  if(!authenticated)return <Login onLogin={handleLogin}/>;
  if(!profile)return <div className="loading-page">Carregando CRM...</div>;
  return <div className="app"><Sidebar page={page} setPage={setPage} open={open} setOpen={setOpen} onLogout={logout} profile={profile}/><main><Header title={titles[page][0]} subtitle={titles[page][1]} setOpen={setOpen} setPage={setPage} notify={setToast} profile={profile} onLogout={logout}/>
    {page==='dashboard'&&<Dashboard patients={patients} appointments={appointments} transactions={transactions} goals={goals} profile={profile} setPage={setPage}/>}
    {page==='patients'&&<Patients patients={patients} reload={reload} notify={setToast}/>}
    {page==='schedule'&&<Schedule patients={patients} appointments={appointments} profile={profile} reload={reload} notify={setToast}/>}
    {page==='records'&&<Records patients={patients} records={records} reload={reload} notify={setToast}/>}
    {page==='packages'&&<Packages patients={patients} packages={packages} reload={reload} notify={setToast}/>}
    {page==='exercises'&&<Exercises patients={patients} exercises={exercises} reload={reload} notify={setToast}/>}
    {page==='consents'&&<Consents patients={patients} consents={consents} reload={reload} notify={setToast}/>}
    {page==='financial'&&<Financial patients={patients} profile={profile} transactions={transactions} reload={reload} notify={setToast}/>}
    {page==='reports'&&<Reports patients={patients} appointments={appointments} transactions={transactions} packages={packages} goals={goals}/>}
    {page==='goals'&&<Goals goals={goals} reload={reload} notify={setToast}/>}
    {page==='profile'&&<Profile profile={profile} reload={reload} notify={setToast}/>}
  </main>{toast&&<div className="toast"><Check size={18}/>{toast}</div>}
  {entering&&<div className="entry-animation" role="status" aria-live="polite">
    <div className="entry-rings"><i/><i/><i/></div>
    <div className="entry-logo"><img src="/devcore-symbol.png" alt="DevCore Tecnologia"/></div>
    <div className="entry-copy"><span>DEVCORE TECNOLOGIA</span><h2>Bem-vinda{profile?.fullName?`, ${profile.fullName}`:''}</h2><p>Seu CRM está pronto para cuidar da sua rotina.</p></div>
    <div className="entry-progress"><i/></div>
  </div>}
  </div>;
}

export default App;
