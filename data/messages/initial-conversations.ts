import { Conversation } from "@/types/messages";

const getTimeAgo = (minutes: number) => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - minutes);
  return date.toISOString();
};

// Seed conversations shown when the Messages app first opens.
// Each contact name here must match one in `initial-contacts.ts`.
// Edit / extend to set the tone for visitors.
export const initialConversations: Conversation[] = [
  {
    id: "11111111-1111-1111-1111-111111111111",
    recipients: [
      { id: "22222222-2222-2222-2222-222222222222", name: "Ada Lovelace" },
    ],
    lastMessageTime: getTimeAgo(2),
    unreadCount: 1,
    pinned: true,
    messages: [
      {
        id: "33333333-3333-3333-3333-333333333333",
        content: "what are you working on lately?",
        sender: "me",
        timestamp: getTimeAgo(5),
      },
      {
        id: "44444444-4444-4444-4444-444444444444",
        content:
          "I have been sketching loops that rewrite themselves. The Engine is quiet today; I have time to think.",
        sender: "Ada Lovelace",
        timestamp: getTimeAgo(2),
      },
    ],
  },
  {
    id: "55555555-5555-5555-5555-555555555555",
    recipients: [
      { id: "66666666-6666-6666-6666-666666666666", name: "Hayao Miyazaki" },
      { id: "77777777-7777-7777-7777-777777777777", name: "Marie Curie" },
    ],
    lastMessageTime: getTimeAgo(60),
    unreadCount: 0,
    pinned: false,
    messages: [
      {
        id: "88888888-8888-8888-8888-888888888888",
        content: "what do you both do when a project gets stuck?",
        sender: "me",
        timestamp: getTimeAgo(120),
      },
      {
        id: "99999999-9999-9999-9999-999999999999",
        content: "Walk in the woods. The work waits patiently.",
        sender: "Hayao Miyazaki",
        timestamp: getTimeAgo(90),
      },
      {
        id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
        content: "I return to the measurements. They are honest in a way thoughts are not.",
        sender: "Marie Curie",
        timestamp: getTimeAgo(60),
      },
    ],
  },
];
