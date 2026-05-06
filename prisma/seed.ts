import 'dotenv/config';
import { PrismaClient, UserTier, MessageRole } from '@prisma/client';

const prisma = new PrismaClient();

const SEED_USERS = [
  { email: 'free@test.com', name: 'Free User', tier: UserTier.FREE },
  { email: 'startup@test.com', name: 'Startup User', tier: UserTier.STARTUP },
  { email: 'enterprise@test.com', name: 'Enterprise User', tier: UserTier.ENTERPRISE },
];

const CHAT_TITLES = [
  ['Weather questions', 'Help with code', 'Travel planning'],
  ['Product roadmap', 'Bug investigation', 'Architecture review'],
  ['Enterprise onboarding', 'Data pipeline design', 'Security audit'],
];

const SAMPLE_CONVERSATIONS: Array<{ role: MessageRole; content: string }[]> = [
  [
    { role: MessageRole.user, content: 'Hello, can you help me?' },
    { role: MessageRole.assistant, content: 'Of course! How can I assist you today?' },
    { role: MessageRole.user, content: 'What is the weather like in Istanbul?' },
    { role: MessageRole.assistant, content: 'Istanbul is currently 22°C with sunny skies. Would you like a more detailed forecast?' },
    { role: MessageRole.user, content: 'Yes, what about tomorrow?' },
    { role: MessageRole.assistant, content: 'Tomorrow expects light rain with temperatures around 18°C. I recommend bringing an umbrella.' },
    { role: MessageRole.user, content: 'Thanks! What about the weekend?' },
    { role: MessageRole.assistant, content: 'The weekend looks great — 24°C and clear skies on both Saturday and Sunday.' },
    { role: MessageRole.user, content: 'Perfect for a picnic!' },
    { role: MessageRole.assistant, content: 'Absolutely! Enjoy your weekend plans.' },
  ],
  [
    { role: MessageRole.user, content: 'I need help with a NestJS middleware.' },
    { role: MessageRole.assistant, content: 'Sure! What kind of middleware are you building?' },
    { role: MessageRole.user, content: 'An authentication middleware that validates JWT tokens.' },
    { role: MessageRole.assistant, content: 'In NestJS, you would typically use a Guard for JWT validation rather than middleware. Guards have access to the execution context.' },
    { role: MessageRole.user, content: 'What is the difference between a guard and middleware?' },
    { role: MessageRole.assistant, content: 'Middleware runs before the route handler and has access to request/response objects. Guards run after middleware and can access the execution context, making them ideal for authorization.' },
    { role: MessageRole.user, content: 'That makes sense. Can you show me an example?' },
    { role: MessageRole.assistant, content: 'You can use @nestjs/passport with a JwtStrategy. The guard extracts the token, validates it, and attaches the user to the request.' },
    { role: MessageRole.user, content: 'Great, I will try that approach.' },
    { role: MessageRole.assistant, content: 'Good luck! Let me know if you run into any issues.' },
  ],
  [
    { role: MessageRole.user, content: 'Can you explain cursor-based pagination?' },
    { role: MessageRole.assistant, content: 'Cursor-based pagination uses a pointer (cursor) to the last item returned, rather than an offset. It is more efficient for large datasets.' },
    { role: MessageRole.user, content: 'How does it work with Prisma?' },
    { role: MessageRole.assistant, content: 'In Prisma, you use the cursor parameter with take and skip. You pass the ID of the last item as the cursor and skip 1 to avoid returning it again.' },
    { role: MessageRole.user, content: 'What about sorting?' },
    { role: MessageRole.assistant, content: 'You combine cursor with orderBy. For example, orderBy createdAt descending with a cursor gives you items older than the cursor.' },
    { role: MessageRole.user, content: 'Is it better than offset pagination?' },
    { role: MessageRole.assistant, content: 'For chat-like data that grows continuously, yes. Offset pagination can skip or duplicate items when new data is inserted. Cursor pagination is stable.' },
    { role: MessageRole.user, content: 'Makes sense for a chat app.' },
    { role: MessageRole.assistant, content: 'Exactly. Chat apps are the ideal use case for cursor-based pagination.' },
  ],
];

async function main() {
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log('Database already seeded, skipping.');
    return;
  }

  console.log('Seeding database...');

  for (let i = 0; i < SEED_USERS.length; i++) {
    const userData = SEED_USERS[i];
    const titles = CHAT_TITLES[i];

    const user = await prisma.user.create({
      data: {
        email: userData.email,
        name: userData.name,
        tier: userData.tier,
      },
    });

    console.log(`  Created user: ${user.email} (${user.tier})`);

    for (let j = 0; j < titles.length; j++) {
      const conversation = SAMPLE_CONVERSATIONS[j];
      const baseDate = new Date();
      baseDate.setDate(baseDate.getDate() - (6 - j * 2));

      const chat = await prisma.chat.create({
        data: {
          title: titles[j],
          userId: user.id,
          lastMessageAt: new Date(baseDate.getTime() + conversation.length * 60000),
          createdAt: baseDate,
        },
      });

      const messages = conversation.map((msg, idx) => ({
        chatId: chat.id,
        role: msg.role,
        content: msg.content,
        metadata: msg.role === MessageRole.assistant && j === 0 && idx === 3
          ? { toolExecutions: [{ tool: 'getCurrentWeather', params: { city: 'Istanbul' }, result: { temp: 22, condition: 'sunny' } }] }
          : undefined,
        createdAt: new Date(baseDate.getTime() + idx * 60000),
      }));

      await prisma.message.createMany({ data: messages });

      console.log(`    Created chat: "${chat.title}" with ${messages.length} messages`);
    }
  }

  console.log('Seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
