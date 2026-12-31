import { redirect } from "next/navigation";

// সাধারণ নিবন্ধন বন্ধ: শিক্ষকের অ্যাকাউন্ট শুধু Admin তৈরি করবেন
export default function SignupPage() {
  redirect("/login");
}
