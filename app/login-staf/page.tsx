// Mengarahkan rute lama /login-staf ke halaman utama (/) yang sekarang menjadi halaman login.
import { redirect } from "next/navigation";

export default function LoginStafRedirect() {
  redirect("/");
}
