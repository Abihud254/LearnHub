import LoginForm from "./login-form";

export const instant = false;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const nextPath =
    params.next === "/my-learning" ||
    params.next?.startsWith("/my-learning/")
      ? params.next
      : "/my-learning";
  return <LoginForm nextPath={nextPath} />;
}
