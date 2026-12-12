import { redirect } from "next/navigation";

// Consultation clients sign in on the normal portal login; "/" sends them to their consultation.
export default function ConsultIndex() {
  redirect("/");
}
