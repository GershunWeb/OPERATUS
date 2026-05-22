"use client";

import { FormEvent, useEffect, useState } from "react";
import { Shield, UserPlus } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Toast } from "@/components/ui/toast";
import { loadWorkspace, saveWorkspace, type TeamMember, type WorkspaceState } from "@/lib/workspace";

export default function SettingsPage() {
  const [workspace, setWorkspace] = useState<WorkspaceState | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const current = loadWorkspace();
    setWorkspace(current);
    setMembers(current?.team ?? []);
  }, []);

  function addMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("fullName") ?? "").trim();
    const role = String(form.get("role") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();

    if (!fullName || !role || !description) {
      setError("Заполните ФИО, роль и описание доступа.");
      return;
    }

    const nextMembers = [...members, { fullName, role, description }];
    setMembers(nextMembers);
    if (workspace) {
      const updated = { ...workspace, team: nextMembers };
      saveWorkspace(updated);
      setWorkspace(updated);
    }
    setError("");
    setNotice("Участник добавлен в команду.");
    event.currentTarget.reset();
    window.setTimeout(() => setNotice(""), 2400);
  }

  return (
    <AppShell>
      <Toast message={notice} />
      <div className="topbar">
        <div>
          <p className="eyebrow">Контроль доступа</p>
          <h1>Команда, роли и аудит</h1>
          <p className="muted">Новый аккаунт начинается без сотрудников. Добавьте людей вручную и задайте им роли.</p>
        </div>
      </div>

      <section className="grid two">
        <article className="card">
          <h2>Добавить участника</h2>
          <form className="grid" onSubmit={addMember}>
            <input className="input" name="fullName" placeholder="ФИО" />
            <input className="input" name="role" placeholder="Роль: владелец, менеджер, сотрудник" />
            <textarea className="textarea" name="description" placeholder="Описание доступа и обязанностей" />
            {error ? <p className="status warn">{error}</p> : null}
            <button className="button primary" type="submit">
              <UserPlus size={17} />
              Добавить участника
            </button>
          </form>
        </article>

        <article className="card">
          <h2>Участники</h2>
          {members.length === 0 ? (
            <p className="muted">Команда пока пустая. Здесь появятся сотрудники, которых вы добавите.</p>
          ) : (
            <div className="list scroll-panel">
              {members.map((member) => (
                <div className="row" key={`${member.fullName}-${member.role}`}>
                  <div>
                    <strong>{member.fullName}</strong>
                    <p className="muted" style={{ margin: "4px 0 0" }}>
                      {member.description}
                    </p>
                  </div>
                  <span className="status">
                    <Shield size={15} />
                    {member.role}
                  </span>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>
    </AppShell>
  );
}
