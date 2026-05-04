import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  acceptFriendRequest,
  clearNotifications,
  fetchChatHistory,
  fetchFriends,
  fetchIncomingRequests,
  fetchMe,
  fetchNotifications,
  fetchOutgoingRequests,
  fetchSounds,
  login,
  register,
  rejectFriendRequest,
  searchUsers,
  sendChatMessage,
  sendFriendRequest,
  sendNotification,
  uploadAvatar,
} from "./api";
import { AvatarImage } from "./AvatarImage";
import "./App.css";
import { playNotificationSound, SOUND_LABELS } from "./sounds";
import type { AuthResponse, ChatMessageDto, FriendRequestDto, FriendSummary, NotificationPayload, UserSearchHit } from "./types";
import { useNotifySocket } from "./useNotifySocket";

type AuthTab = "login" | "register";
type MainNav = "pulse" | "colleagues" | "messages" | "account";

function readStoredAuth(): AuthResponse | null {
  try {
    const raw = localStorage.getItem("notify_auth");
    if (!raw) return null;
    const o = JSON.parse(raw) as Record<string, unknown>;
    if (typeof o.token === "string" && typeof o.username === "string") {
      const userId = typeof o.userId === "number" ? o.userId : Number(o.userId);
      const hasAvatar = typeof o.hasAvatar === "boolean" ? o.hasAvatar : false;
      return { token: o.token, username: o.username, userId: Number.isFinite(userId) ? userId : 0, hasAvatar };
    }
    localStorage.removeItem("notify_auth");
    return null;
  } catch {
    return null;
  }
}

function requestBrowserNotification(title: string, body: string) {
  if (typeof Notification === "undefined") return;
  if (Notification.permission === "granted") {
    new Notification(title, { body });
  }
}

export default function App() {
  const [authTab, setAuthTab] = useState<AuthTab>("login");
  const [auth, setAuth] = useState<AuthResponse | null>(() => readStoredAuth());
  const [mainNav, setMainNav] = useState<MainNav>("pulse");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [regUser, setRegUser] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPass, setRegPass] = useState("");

  const [sounds, setSounds] = useState<string[]>([]);
  const [toUser, setToUser] = useState("");
  const [recipientQuery, setRecipientQuery] = useState("");
  const [recipientHits, setRecipientHits] = useState<UserSearchHit[]>([]);
  const [msg, setMsg] = useState("");
  const [soundId, setSoundId] = useState("soft-bell");
  const [items, setItems] = useState<NotificationPayload[]>([]);

  const [me, setMe] = useState<{ username: string; userId: number; hasAvatar: boolean } | null>(null);
  const [friends, setFriends] = useState<FriendSummary[]>([]);
  const [incoming, setIncoming] = useState<FriendRequestDto[]>([]);
  const [outgoing, setOutgoing] = useState<FriendRequestDto[]>([]);
  const [friendSearchQ, setFriendSearchQ] = useState("");
  const [friendSearchHits, setFriendSearchHits] = useState<UserSearchHit[]>([]);

  const [chatPeer, setChatPeer] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessageDto[]>([]);
  const [chatInput, setChatInput] = useState("");
  const chatPeerRef = useRef<string | null>(null);
  const authUsernameRef = useRef<string | null>(null);

  const token = auth?.token ?? null;

  useEffect(() => {
    chatPeerRef.current = chatPeer;
  }, [chatPeer]);
  useEffect(() => {
    authUsernameRef.current = auth?.username ?? null;
  }, [auth?.username]);

  const pushIncoming = useCallback((n: NotificationPayload) => {
    setItems((prev) => [n, ...prev]);
    playNotificationSound(n.soundId);
    requestBrowserNotification(`De ${n.fromUsername}`, n.message);
  }, []);

  const pushChat = useCallback((m: ChatMessageDto) => {
    const peer = chatPeerRef.current;
    const meName = authUsernameRef.current;
    if (!peer || !meName) return;
    const involves =
      (m.fromUsername === meName && m.toUsername === peer) || (m.fromUsername === peer && m.toUsername === meName);
    if (!involves) return;
    setChatMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
  }, []);

  const { connected } = useNotifySocket({ token, onMessage: pushIncoming, onChat: pushChat });

  const persistAuth = useCallback((a: AuthResponse | null) => {
    setAuth(a);
    if (a) localStorage.setItem("notify_auth", JSON.stringify(a));
    else localStorage.removeItem("notify_auth");
  }, []);

  const loadPulse = useCallback(async () => {
    if (!auth) return;
    setLoading(true);
    setError(null);
    try {
      const [s, n, m] = await Promise.all([fetchSounds(auth.token), fetchNotifications(auth.token), fetchMe(auth.token)]);
      setSounds(s);
      setSoundId(s[0] ?? "soft-bell");
      setItems(n);
      setMe(m);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao carregar");
    } finally {
      setLoading(false);
    }
  }, [auth]);

  const loadColleagues = useCallback(async () => {
    if (!auth) return;
    setLoading(true);
    setError(null);
    try {
      const [f, inc, out, m] = await Promise.all([
        fetchFriends(auth.token),
        fetchIncomingRequests(auth.token),
        fetchOutgoingRequests(auth.token),
        fetchMe(auth.token),
      ]);
      setFriends(f);
      setIncoming(inc);
      setOutgoing(out);
      setMe(m);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao carregar");
    } finally {
      setLoading(false);
    }
  }, [auth]);

  const loadChatThread = useCallback(async () => {
    if (!auth || !chatPeer) return;
    setLoading(true);
    setError(null);
    try {
      const hist = await fetchChatHistory(auth.token, chatPeer);
      setChatMessages(hist);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao carregar conversa");
    } finally {
      setLoading(false);
    }
  }, [auth, chatPeer]);

  useEffect(() => {
    if (!auth) return;
    if (mainNav === "pulse") void loadPulse();
    if (mainNav === "colleagues") void loadColleagues();
    if (mainNav === "account") void loadPulse();
  }, [auth, mainNav, loadPulse, loadColleagues]);

  useEffect(() => {
    if (mainNav === "messages" && auth) void loadColleagues();
  }, [mainNav, auth, loadColleagues]);

  useEffect(() => {
    if (mainNav === "messages" && chatPeer && auth) void loadChatThread();
  }, [mainNav, chatPeer, auth, loadChatThread]);

  useEffect(() => {
    if (!auth || recipientQuery.trim().length < 1) {
      setRecipientHits([]);
      return;
    }
    const t = window.setTimeout(() => {
      void searchUsers(auth.token, recipientQuery.trim(), 15).then(setRecipientHits).catch(() => setRecipientHits([]));
    }, 280);
    return () => window.clearTimeout(t);
  }, [auth, recipientQuery]);

  useEffect(() => {
    if (!auth || friendSearchQ.trim().length < 1) {
      setFriendSearchHits([]);
      return;
    }
    const t = window.setTimeout(() => {
      void searchUsers(auth.token, friendSearchQ.trim(), 15).then(setFriendSearchHits).catch(() => setFriendSearchHits([]));
    }, 280);
    return () => window.clearTimeout(t);
  }, [auth, friendSearchQ]);

  useEffect(() => {
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      void Notification.requestPermission();
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      persistAuth(await login(loginUser, loginPass));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha no login");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      persistAuth(await register(regUser, regEmail, regPass));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha no registo");
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !toUser.trim()) return;
    setError(null);
    setLoading(true);
    try {
      await sendNotification(auth.token, toUser.trim(), msg.trim(), soundId);
      setMsg("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar");
    } finally {
      setLoading(false);
    }
  };

  const handleClearNotifications = async () => {
    if (!auth) return;
    if (!window.confirm("Limpar todas as notificações recebidas?")) return;
    setError(null);
    setLoading(true);
    try {
      await clearNotifications(auth.token);
      setItems([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao limpar");
    } finally {
      setLoading(false);
    }
  };

  const handleSendFriendRequest = async (username: string) => {
    if (!auth) return;
    setError(null);
    setLoading(true);
    try {
      await sendFriendRequest(auth.token, username);
      setFriendSearchQ("");
      setFriendSearchHits([]);
      await loadColleagues();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pedido falhou");
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (id: number) => {
    if (!auth) return;
    setLoading(true);
    try {
      await acceptFriendRequest(auth.token, id);
      await loadColleagues();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro");
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async (id: number) => {
    if (!auth) return;
    setLoading(true);
    try {
      await rejectFriendRequest(auth.token, id);
      await loadColleagues();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro");
    } finally {
      setLoading(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !chatPeer || !chatInput.trim()) return;
    setError(null);
    setLoading(true);
    try {
      const sent = await sendChatMessage(auth.token, chatPeer, chatInput.trim());
      setChatInput("");
      setChatMessages((prev) => (prev.some((x) => x.id === sent.id) ? prev : [...prev, sent]));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Mensagem não enviada");
    } finally {
      setLoading(false);
    }
  };

  const handleAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !auth) return;
    setError(null);
    setLoading(true);
    try {
      const m = await uploadAvatar(auth.token, file);
      setMe(m);
      persistAuth({ ...auth, hasAvatar: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload falhou");
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  };

  const previewSound = () => playNotificationSound(soundId);

  const logout = () => {
    persistAuth(null);
    setItems([]);
    setFriends([]);
    setChatPeer(null);
    setChatMessages([]);
    setMe(null);
    setLoginPass("");
  };

  const soundOptions = useMemo(() => Array.from(new Set(sounds)), [sounds]);

  if (!auth) {
    return (
      <div className="corp corp-auth">
        <div className="corp-auth-visual" aria-hidden="true">
          <div className="corp-auth-visual-inner">
            <div className="corp-orbit" />
            <img
              className="corp-illus"
              src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=900&q=80"
              alt=""
            />
          </div>
        </div>
        <div className="corp-auth-panel">
          <div className="corp-logo-block">
            <div className="corp-logo-svg" aria-hidden />
            <div>
              <h1 className="corp-product">Apex Notify</h1>
              <p className="corp-tagline">Comunicação interna segura para equipas globais.</p>
            </div>
          </div>
          <div className="corp-card">
            <div className="corp-seg">
              <button type="button" className={authTab === "login" ? "active" : ""} onClick={() => setAuthTab("login")}>
                Entrar
              </button>
              <button type="button" className={authTab === "register" ? "active" : ""} onClick={() => setAuthTab("register")}>
                Registo
              </button>
            </div>
            {error ? <p className="corp-error">{error}</p> : null}
            {authTab === "login" ? (
              <form onSubmit={handleLogin} className="corp-form">
                <label>Utilizador ou e-mail</label>
                <input autoComplete="username" value={loginUser} onChange={(e) => setLoginUser(e.target.value)} required />
                <label>Palavra-passe</label>
                <input type="password" autoComplete="current-password" value={loginPass} onChange={(e) => setLoginPass(e.target.value)} required />
                <button className="corp-btn-primary" type="submit" disabled={loading}>
                  {loading ? "A validar…" : "Entrar na consola"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="corp-form">
                <label>Utilizador</label>
                <input value={regUser} onChange={(e) => setRegUser(e.target.value)} required minLength={3} />
                <label>E-mail profissional</label>
                <input type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} required />
                <label>Palavra-passe</label>
                <input type="password" value={regPass} onChange={(e) => setRegPass(e.target.value)} required minLength={6} />
                <button className="corp-btn-primary" type="submit" disabled={loading}>
                  {loading ? "A criar conta…" : "Criar conta"}
                </button>
              </form>
            )}
          </div>
          <p className="corp-footnote">© {new Date().getFullYear()} Apex Notify · Ambiente de demonstração</p>
        </div>
      </div>
    );
  }

  return (
    <div className="corp corp-app">
      <header className="corp-topbar">
        <div className="corp-topbar-left">
          <div className="corp-logo-svg sm" aria-hidden />
          <div>
            <span className="corp-brand">Apex Notify</span>
            <span className="corp-env">Enterprise</span>
          </div>
        </div>
        <nav className="corp-nav" aria-label="Principal">
          <button type="button" className={mainNav === "pulse" ? "on" : ""} onClick={() => setMainNav("pulse")}>
            Painel
          </button>
          <button type="button" className={mainNav === "colleagues" ? "on" : ""} onClick={() => setMainNav("colleagues")}>
            Colegas
          </button>
          <button type="button" className={mainNav === "messages" ? "on" : ""} onClick={() => setMainNav("messages")}>
            Conversas
          </button>
          <button type="button" className={mainNav === "account" ? "on" : ""} onClick={() => setMainNav("account")}>
            Conta
          </button>
        </nav>
        <div className="corp-topbar-right">
          <span className={`corp-live ${connected ? "ok" : ""}`}>{connected ? "Ligado" : "A ligar…"}</span>
          <div className="corp-user-chip">
            {auth.hasAvatar === true ? (
              <AvatarImage token={auth.token} username={auth.username} hasAvatar className="corp-chip-av" label={auth.username} />
            ) : (
              <span className="corp-chip-av">{auth.username.slice(0, 2).toUpperCase()}</span>
            )}
            <span className="corp-chip-name">{auth.username}</span>
          </div>
          <button type="button" className="corp-btn-ghost" onClick={logout}>
            Sair
          </button>
        </div>
      </header>

      <div className="corp-hero-strip">
        <div className="corp-hero-grid" aria-hidden />
        <div className="corp-hero-content">
          <h2>Operações em tempo real</h2>
          <p>Alertas auditáveis, relações de confiança e mensagens diretas numa única consola.</p>
        </div>
      </div>

      <main className="corp-main">
        {error ? <div className="corp-banner-err">{error}</div> : null}

        {mainNav === "pulse" && (
          <div className="corp-grid-two">
            <section className="corp-panel">
              <h3>Enviar notificação</h3>
              <form onSubmit={handleSend} className="corp-form">
                <label>Destinatário — pesquisar utilizador</label>
                <input
                  type="search"
                  placeholder="Comece a escrever o nome…"
                  value={recipientQuery}
                  onChange={(e) => {
                    setRecipientQuery(e.target.value);
                    if (!e.target.value) setToUser("");
                  }}
                  autoComplete="off"
                />
                {recipientHits.length > 0 && (
                  <ul className="corp-hitlist" role="listbox">
                    {recipientHits.map((h) => (
                      <li key={h.username}>
                        <button
                          type="button"
                          className={toUser === h.username ? "sel" : ""}
                          onClick={() => {
                            setToUser(h.username);
                            setRecipientQuery(h.username);
                          }}
                        >
                          <span className="corp-hit-av">
                            {h.hasAvatar ? (
                              <AvatarImage token={auth.token} username={h.username} hasAvatar label={h.username} className="mini" />
                            ) : (
                              <span className="mini ph">{h.username.slice(0, 2).toUpperCase()}</span>
                            )}
                          </span>
                          {h.username}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {toUser ? (
                  <p className="corp-selected">
                    Selecionado: <strong>{toUser}</strong>
                  </p>
                ) : (
                  <p className="corp-hint">Escolha um utilizador na lista de resultados.</p>
                )}
                <label>Som</label>
                <select value={soundId} onChange={(e) => setSoundId(e.target.value)}>
                  {soundOptions.map((id) => (
                    <option key={id} value={id}>
                      {SOUND_LABELS[id] ?? id}
                    </option>
                  ))}
                </select>
                <button type="button" className="corp-btn-ghost" onClick={previewSound}>
                  Pré-ouvir som
                </button>
                <label>Mensagem</label>
                <textarea value={msg} onChange={(e) => setMsg(e.target.value)} required maxLength={2000} rows={4} />
                <button className="corp-btn-primary" type="submit" disabled={loading || !toUser}>
                  Enviar notificação
                </button>
              </form>
            </section>
            <section className="corp-panel">
              <div className="corp-panel-head">
                <h3>Caixa de entrada</h3>
                <button type="button" className="corp-btn-danger" onClick={() => void handleClearNotifications()} disabled={loading || items.length === 0}>
                  Limpar tudo
                </button>
              </div>
              {items.length === 0 ? (
                <p className="corp-muted">Sem notificações.</p>
              ) : (
                <ul className="corp-notify-list">
                  {items.map((n) => (
                    <li key={n.id} className="corp-notify-item anim-in">
                      <div className="corp-notify-top">
                        <strong>{n.fromUsername}</strong>
                        <span>
                          {new Date(n.createdAt).toLocaleString()} · {SOUND_LABELS[n.soundId] ?? n.soundId}
                        </span>
                      </div>
                      <p>{n.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {mainNav === "colleagues" && (
          <div className="corp-colleagues">
            <section className="corp-panel">
              <h3>Os meus colegas</h3>
              {friends.length === 0 ? (
                <p className="corp-muted">Ainda sem colegas aceites. Envie pedidos abaixo.</p>
              ) : (
                <ul className="corp-friend-grid">
                  {friends.map((f) => (
                    <li key={f.username} className="corp-friend-card anim-in">
                      <div className="corp-friend-av">
                        {f.hasAvatar ? (
                          <AvatarImage token={auth.token} username={f.username} hasAvatar label={f.username} className="lg" />
                        ) : (
                          <span className="lg ph">{f.username.slice(0, 2).toUpperCase()}</span>
                        )}
                      </div>
                      <span>{f.username}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <div className="corp-grid-two">
              <section className="corp-panel">
                <h3>Pedidos recebidos</h3>
                {incoming.length === 0 ? (
                  <p className="corp-muted">Nenhum pedido pendente.</p>
                ) : (
                  <ul className="corp-req-list">
                    {incoming.map((r) => (
                      <li key={r.id} className="corp-req anim-in">
                        <span>
                          <strong>{r.fromUsername}</strong> quer conectar
                        </span>
                        <div className="corp-req-actions">
                          <button type="button" className="corp-btn-primary sm" onClick={() => void handleAccept(r.id)}>
                            Aceitar
                          </button>
                          <button type="button" className="corp-btn-ghost sm" onClick={() => void handleReject(r.id)}>
                            Recusar
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <section className="corp-panel">
                <h3>Pedidos enviados</h3>
                {outgoing.length === 0 ? (
                  <p className="corp-muted">Sem pedidos em espera.</p>
                ) : (
                  <ul className="corp-req-list">
                    {outgoing.map((r) => (
                      <li key={r.id} className="corp-req">
                        Pendente para <strong>{r.toUsername}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
            <section className="corp-panel">
              <h3>Novo pedido de colega</h3>
              <p className="corp-muted">Pesquise por nome de utilizador e envie o convite.</p>
              <input type="search" placeholder="Pesquisar…" value={friendSearchQ} onChange={(e) => setFriendSearchQ(e.target.value)} />
              {friendSearchHits.length > 0 && (
                <ul className="corp-hitlist">
                  {friendSearchHits.map((h) => (
                    <li key={h.username}>
                      <div className="corp-hit-row">
                        <span className="corp-hit-av">
                          {h.hasAvatar ? (
                            <AvatarImage token={auth.token} username={h.username} hasAvatar label={h.username} className="mini" />
                          ) : (
                            <span className="mini ph">{h.username.slice(0, 2).toUpperCase()}</span>
                          )}
                        </span>
                        <span>{h.username}</span>
                        {h.username !== auth.username && (
                          <button type="button" className="corp-btn-primary sm" onClick={() => void handleSendFriendRequest(h.username)}>
                            Enviar pedido
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {mainNav === "messages" && (
          <div className="corp-chat-layout">
            <aside className="corp-panel corp-chat-aside">
              <h3>Colegas</h3>
              {friends.length === 0 ? (
                <p className="corp-muted">Aceite colegas no separador Colegas para conversar.</p>
              ) : (
                <ul className="corp-chat-peers">
                  {friends.map((f) => (
                    <li key={f.username}>
                      <button type="button" className={chatPeer === f.username ? "peer on" : "peer"} onClick={() => setChatPeer(f.username)}>
                        <span className="corp-hit-av">
                          {f.hasAvatar ? (
                            <AvatarImage token={auth.token} username={f.username} hasAvatar label={f.username} className="mini" />
                          ) : (
                            <span className="mini ph">{f.username.slice(0, 2).toUpperCase()}</span>
                          )}
                        </span>
                        {f.username}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </aside>
            <section className="corp-panel corp-chat-main">
              {!chatPeer ? (
                <p className="corp-muted">Selecione um colega à esquerda.</p>
              ) : (
                <>
                  <h3>Conversa com {chatPeer}</h3>
                  <div className="corp-chat-thread">
                    {chatMessages.map((m) => {
                      const mine = m.fromUsername === auth.username;
                      return (
                        <div key={m.id} className={`corp-bubble ${mine ? "mine" : "theirs"} anim-in`}>
                          <span className="corp-bubble-meta">{mine ? "Eu" : m.fromUsername}</span>
                          <p>{m.content}</p>
                          <span className="corp-bubble-time">{new Date(m.createdAt).toLocaleTimeString()}</span>
                        </div>
                      );
                    })}
                  </div>
                  <form onSubmit={handleSendChat} className="corp-chat-form">
                    <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Escreva a mensagem…" maxLength={4000} />
                    <button className="corp-btn-primary" type="submit" disabled={loading || !chatInput.trim()}>
                      Enviar
                    </button>
                  </form>
                </>
              )}
            </section>
          </div>
        )}

        {mainNav === "account" && (
          <section className="corp-panel corp-account">
            <h3>Perfil e segurança</h3>
            <div className="corp-account-row">
              <div className="corp-account-av-wrap">
                {me?.hasAvatar ? (
                  <AvatarImage token={auth.token} username={auth.username} hasAvatar className="corp-account-av" label="Avatar" />
                ) : (
                  <div className="corp-account-av ph">{auth.username.slice(0, 2).toUpperCase()}</div>
                )}
              </div>
              <div>
                <p>
                  <strong>{auth.username}</strong>
                </p>
                <p className="corp-muted">ID interno: {me?.userId ?? auth.userId}</p>
                <label className="corp-file">
                  <input type="file" accept="image/jpeg,image/png" onChange={(e) => void handleAvatar(e)} />
                  <span>Escolher foto de perfil (JPEG ou PNG, máx. ~350 KB)</span>
                </label>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="corp-footer">
        <span>Apex Notify</span>
        <span>·</span>
        <span>SLA-ready messaging fabric</span>
        <span>·</span>
        <button type="button" className="linkish" onClick={() => void loadPulse()} disabled={loading}>
          Sincronizar painel
        </button>
      </footer>
    </div>
  );
}
