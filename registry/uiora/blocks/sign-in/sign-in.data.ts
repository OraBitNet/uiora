import type { SignInAccount } from "./sign-in";

/** 示例账号：预览与安装后的首次渲染都使用这组数据。 */
export const signInPeople: SignInAccount[] = [
  { name: "Emma Collins", email: "emma@northwind.studio", photo: "/media/people/emma-collins.svg" },
  { name: "Marcus Johnson", email: "marcus@northwind.studio", photo: "/media/people/marcus-johnson.svg" },
  { name: "Ava Mitchell", email: "ava@northwind.studio", photo: "/media/people/ava-mitchell.svg" },
  { name: "Jasmine Brooks", email: "jasmine@northwind.studio", photo: "/media/people/jasmine-brooks.svg" },
  { name: "Sofia Ramirez", email: "sofia@northwind.studio", photo: "/media/people/sofia-ramirez.svg" },
];

export const signInSample = {
  demoCode: "123456",
} as const;
