"use client";

import { useEffect, useState } from "react";
import { Bot, CheckCircle2, Clock3, ListChecks, SendHorizontal, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { loadWorkspace } from "@/lib/workspace";

type ChatMessage = {
  id: string;
  author: "user" | "ai";
  text: string;
  createdAt: string;
};

type ActivityItem = {
  id: string;
  title: string;
  description: string;
};

const placeholderReplies = [
  "Здравствуйте. Я уже вижу вашу задачу, но полноценный ИИ-оператор пока находится в разработке. Сейчас я могу безопасно принять запрос, объяснить следующий шаг и не выполнять внешние действия без подтверждения.",
  "Принял задачу. На этом этапе я работаю в демо-безопасном режиме: не пишу клиентам и не меняю данные сам, пока не будут подключены реальные интеграции и правила согласования.",
  "Понял вас. Когда модуль будет включён полностью, я смогу проверять контекст бизнеса, готовить ответ клиенту, создавать счета и отправлять действия на согласование владельцу.",
  "Задача зафиксирована. Сейчас я могу только показать будущий сценарий работы: сначала анализ данных, потом предложение действия, затем подтверждение человеком и только после этого отправка или изменение."
];
const fallbackReply = "Здравствуйте, к сожалению я ещё в разработке. Сейчас я могу принять задачу и показать будущую логику работы, но реальные действия пока не выполняю.";

export default function AssistantPage() {
  const [isRunning, setIsRunning] = useState(false);
  const [command, setCommand] = useState("");
  const [result, setResult] = useState("Оператор ещё не запускался.");
  const [connectedCount, setConnectedCount] = useState(0);
  const [replyIndex, setReplyIndex] = useState(0);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      author: "ai",
      text: "Здравствуйте. Я ИИ-оператор Operatus. Пока я работаю в режиме аккуратной заглушки: принимаю задачи, показываю будущую логику и не выполняю реальные действия без подключённых интеграций.",
      createdAt: new Date().toISOString()
    }
  ]);

  useEffect(() => {
    setConnectedCount(loadWorkspace()?.connectedIntegrations.length ?? 0);
  }, []);

  function runOperator() {
    if (!command.trim()) {
      setResult("Введите задачу для ИИ-оператора.");
      return;
    }
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      author: "user",
      text: command.trim(),
      createdAt: new Date().toISOString()
    };
    setIsRunning(true);
    setMessages((current) => [...current, userMessage]);
    setActivity([
      {
        id: crypto.randomUUID(),
        title: "Команда принята",
        description: "Оператор получил задачу и перевёл её в безопасный сценарий выполнения."
      },
      {
        id: crypto.randomUUID(),
        title: "Проверка доступа",
        description: connectedCount === 0 ? "Интеграции не подключены, поэтому внешние действия заблокированы." : "Проверяются подключённые интеграции и права доступа."
      },
      {
        id: crypto.randomUUID(),
        title: "План действия",
        description: "Реальная отправка сообщений, создание счетов и изменение данных будут доступны после включения backend-исполнителей."
      }
    ]);
    setCommand("");
    window.setTimeout(() => {
      const reply = placeholderReplies[replyIndex % placeholderReplies.length] ?? fallbackReply;
      const aiMessage: ChatMessage = {
        id: crypto.randomUUID(),
        author: "ai",
        text: connectedCount === 0 ? `${reply} Для настоящей работы сначала подключите хотя бы одну интеграцию.` : reply,
        createdAt: new Date().toISOString()
      };
      setMessages((current) => [...current, aiMessage]);
      setReplyIndex((current) => current + 1);
      setResult("Задача принята в безопасный режим. Реальные внешние действия будут выполняться после подключения backend-исполнителей, интеграций и правил согласования.");
      setIsRunning(false);
    }, 650);
  }

  return (
    <AppShell>
      <div className="topbar">
        <div>
          <p className="eyebrow">ИИ-оператор</p>
          <h1>Ставьте задачи, согласовывайте, автоматизируйте</h1>
          <p className="muted">Ассистент учитывает память о клиентах, финансы, интеграции и правила безопасности перед каждым действием.</p>
        </div>
      </div>
      <section className="grid two">
        <article className="card">
          <h2>Команда</h2>
          <textarea
            className="textarea"
            value={command}
            onChange={(event) => setCommand(event.target.value)}
            placeholder="Напишите, что должен сделать ИИ-оператор"
          />
          <button className="button primary" type="button" style={{ marginTop: 12 }} onClick={runOperator} disabled={isRunning}>
            <SendHorizontal size={17} />
            {isRunning ? "Выполняю..." : "Запустить оператора"}
          </button>
        </article>
        <article className="card list-card">
          <h2>Чат с оператором</h2>
          <div className="assistant-chat scroll-panel">
            {messages.map((message) => (
              <div className={`chat-bubble ${message.author === "ai" ? "ai" : "user"}`} key={message.id}>
                <div className="chat-meta">
                  {message.author === "ai" ? <Bot size={14} /> : <SendHorizontal size={14} />}
                  {message.author === "ai" ? "ИИ-оператор" : "Вы"}
                </div>
                <p>{message.text}</p>
              </div>
            ))}
            {isRunning ? (
              <div className="chat-bubble ai">
                <div className="chat-meta">
                  <Clock3 size={14} />
                  ИИ-оператор
                </div>
                <p>Думаю над задачей...</p>
              </div>
            ) : null}
          </div>
        </article>
      </section>
      <section className="grid two" style={{ marginTop: 16 }}>
        <article className="card">
          <h2>Прогресс выполнения</h2>
          {!activity.length ? (
            <div className="empty-state">
              <ListChecks size={22} />
              <p className="muted">Пока команд не было. Когда вы запустите оператора, здесь появятся шаги выполнения.</p>
            </div>
          ) : (
            <div className="activity-list">
              {activity.map((item) => (
                <div className="activity-item" key={item.id}>
                  <CheckCircle2 size={17} />
                  <div>
                    <strong>{item.title}</strong>
                    <p className="muted">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>
        <article className="card">
          <h2>Память и ограничения</h2>
          <p className="muted">Подключено интеграций: {connectedCount}</p>
          <p className="muted">{result}</p>
          <span className="status good">
            <ShieldCheck size={15} />
            Политики безопасности активны
          </span>
        </article>
      </section>
    </AppShell>
  );
}
