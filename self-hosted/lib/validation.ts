export function normalizePhone(value: unknown) {
  return typeof value === "string" ? value.replace(/\s+/g, "").trim() : "";
}

export function normalizeStudentId(value: unknown) {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}

export function cleanText(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function validateRegistration(input: Record<string, unknown>) {
  const realName = cleanText(input.realName, 20);
  const phone = normalizePhone(input.phone);
  const studentId = normalizeStudentId(input.studentId);
  const school = cleanText(input.school, 80);
  const password = typeof input.password === "string" ? input.password : "";

  if (!/^[\p{Script=Han}A-Za-z·\s]{2,20}$/u.test(realName)) return { error: "请填写真实姓名。" } as const;
  if (!/^1[3-9]\d{9}$/.test(phone)) return { error: "请填写正确的中国大陆手机号。" } as const;
  if (!/^[A-Z0-9_-]{4,32}$/.test(studentId)) return { error: "学号应为 4—32 位字母、数字、下划线或横线。" } as const;
  if (!school) return { error: "请选择或填写所在院校。" } as const;
  if (password.length < 8 || password.length > 72 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) return { error: "密码需为 8—72 位，并同时包含字母和数字。" } as const;
  if (input.consent !== true && input.consent !== "on") return { error: "请阅读并同意社区公约与隐私说明。" } as const;
  return { realName, phone, studentId, school, password } as const;
}
