/** The message a teacher pastes into the class chat: how to join, step by step. */
export function inviteText(origin: string, klass: { name: string; code: string }, en = false): string {
  const link = `${origin}/kirish`;
  return en
    ? [
        `SAT Math: class ${klass.name}`,
        "",
        `1. Open the link: ${link}`,
        `2. Class code: ${klass.code}`,
        "3. Type your full name.",
        "4. Choose a PIN of 4–8 digits and write it down.",
        "",
        "Next time, type the same name and the same PIN. If you forget the PIN, tell your teacher.",
      ].join("\n")
    : [
        `SAT Math: ${klass.name} sinfi`,
        "",
        `1. Havolani oching: ${link}`,
        `2. Sinf kodi: ${klass.code}`,
        "3. Ism va familiyangizni yozing.",
        "4. 4–8 raqamli PIN o'ylab toping va yozib qo'ying.",
        "",
        "Keyingi safar ham xuddi shu ism va PIN bilan kirasiz. PIN esdan chiqsa, o'qituvchingizga ayting.",
      ].join("\n");
}
