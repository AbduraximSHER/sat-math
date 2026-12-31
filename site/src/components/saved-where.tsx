"use client";

import { T } from "@/components/t";
import { useAccount } from "@/lib/account";

/** Says where this visitor's results really go: the account for a signed-in student, otherwise this device only. */
export function SavedWhere() {
  const { me } = useAccount();
  if (me?.student)
    return (
      <T
        uz="Natijalar akkauntingizda saqlanadi va o'qituvchiga ko'rinadi."
        en="Your results are saved to your account and your teacher can see them."
      />
    );
  return <T uz="Natijalar shu qurilmada saqlanadi." en="Your results are saved on this device." />;
}
