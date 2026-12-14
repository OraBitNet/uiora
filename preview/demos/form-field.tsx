/**
 * FormField 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Button } from "../../registry/uiora/button/button";
import { FormField } from "../../registry/uiora/form-field/form-field";
import { Select } from "../../registry/uiora/select/select";

const formFieldRoles = [
  { value: "product", label: "产品经理" },
  { value: "design", label: "设计师" },
  { value: "engineering", label: "工程师" },
  { value: "ops", label: "运营" },
];

const formFieldInitial = { name: "陈可", email: "", username: "chen_ke", role: "" };
type FormFieldValues = typeof formFieldInitial;
type FormFieldKey = keyof FormFieldValues;

function validateFormField(values: FormFieldValues) {
  const errors: Partial<Record<FormFieldKey, string>> = {};

  if (!values.name.trim()) errors.name = "请输入姓名";

  if (!values.email.trim()) errors.email = "请输入工作邮箱";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = "请输入完整的邮箱地址";
  }

  if (!values.username.trim()) errors.username = "请输入用户名";
  else if (!/^[a-z0-9_]{3,20}$/.test(values.username)) {
    errors.username = "只能使用小写字母、数字与下划线，3–20 位";
  }

  if (!values.role) errors.role = "请选择角色";

  return errors;
}

export function Registration() {
  const [values, setValues] = React.useState(formFieldInitial);
  const [bio, setBio] = React.useState("");
  const [touched, setTouched] = React.useState<Partial<Record<FormFieldKey, boolean>>>({});
  const [submitted, setSubmitted] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [created, setCreated] = React.useState(false);
  const nameRef = React.useRef<HTMLInputElement>(null);
  const emailRef = React.useRef<HTMLInputElement>(null);
  const usernameRef = React.useRef<HTMLInputElement>(null);
  const roleRef = React.useRef<HTMLButtonElement>(null);
  const timer = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  const errors = validateFormField(values);
  // 只在失焦或提交后报错，避免用户刚开始输入就看到红色提示。
  const shown = (field: FormFieldKey) => (submitted || touched[field] ? errors[field] : undefined);
  const usernameOk = !errors.username && Boolean(values.username);
  const status = created ? `账户已创建，确认链接已发送至 ${values.email}。` : "";

  function setField<Field extends FormFieldKey>(field: Field, value: FormFieldValues[Field]) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setCreated(false);
  }

  function touch(field: FormFieldKey) {
    setTouched((prev) => ({ ...prev, [field]: true }));
  }

  function reset() {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setValues(formFieldInitial);
    setBio("");
    setTouched({});
    setSubmitted(false);
    setSubmitting(false);
    setCreated(false);
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);

    const next = validateFormField(values);
    const refs = { name: nameRef, email: emailRef, username: usernameRef, role: roleRef };
    const first = (["name", "email", "username", "role"] as const).find((field) => next[field]);
    if (first) {
      refs[first].current?.focus();
      return;
    }

    if (timer.current !== null) window.clearTimeout(timer.current);
    setSubmitting(true);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setSubmitting(false);
      setCreated(true);
      setSubmitted(false);
      setTouched({});
    }, 900);
  }

  return (
    <form className="s-form-field-demo" noValidate onSubmit={submit}>
      <FormField label="姓名" required error={shown("name")}>
        <input
          ref={nameRef}
          type="text"
          autoComplete="name"
          value={values.name}
          onChange={(event) => setField("name", event.target.value)}
          onBlur={() => touch("name")}
        />
      </FormField>
      <FormField
        label="工作邮箱"
        required
        hint="我们会向此发送确认链接。"
        error={shown("email")}
      >
        <input
          ref={emailRef}
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={(event) => setField("email", event.target.value)}
          onBlur={() => touch("email")}
        />
      </FormField>
      <FormField
        className="s-form-field-full"
        label="用户名"
        required
        hint="小写字母、数字与下划线"
        error={shown("username")}
        success={usernameOk ? "用户名可用" : undefined}
      >
        <input
          ref={usernameRef}
          type="text"
          autoComplete="username"
          value={values.username}
          onChange={(event) => setField("username", event.target.value)}
          onBlur={() => touch("username")}
        />
      </FormField>
      <FormField className="s-form-field-full" label="角色" required error={shown("role")}>
        <Select
          ref={roleRef}
          label=""
          placeholder="选择角色"
          options={formFieldRoles}
          value={values.role}
          onValueChange={(next) => setField("role", next)}
        />
      </FormField>
      <FormField
        className="s-form-field-full"
        label="简短简介"
        optional
        maxLength={200}
      >
        <textarea
          value={bio}
          placeholder="产品设计师，喜欢排版与安静的界面。"
          onChange={(event) => setBio(event.target.value)}
        />
      </FormField>
      <div className="s-form-field-full s-form-field-actions">
        <p className="s-form-field-status" role="status">
          {status}
        </p>
        <Button type="button" variant="secondary" onClick={reset} disabled={submitting}>
          重置
        </Button>
        <Button type="submit" loading={submitting}>
          {created ? "已创建" : "创建账户"}
        </Button>
      </div>
    </form>
  );
}
