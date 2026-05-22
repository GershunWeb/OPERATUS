import { Test } from "@nestjs/testing";
import { JwtModule } from "@nestjs/jwt";
import { ConfigModule } from "@nestjs/config";
import { AuthService } from "../src/auth/auth.service";
import { PrismaService } from "../src/common/prisma/prisma.service";

describe("AuthService", () => {
  it("is defined with security dependencies", async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), JwtModule.register({})],
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: {}
        }
      ]
    })
      .compile();

    expect(moduleRef.get(AuthService)).toBeDefined();
  });
});
