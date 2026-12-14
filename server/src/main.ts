import { NestExpressApplication } from "@nestjs/platform-express";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "@/app.module.js";
import { setupSwagger } from "@/swagger.js";
import { Logger } from "@nestjs/common";
import { env } from "@/config/env.js";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  if (env.TRUST_PROXY) {
    new Logger("bootstrap").log("trust proxy enable");
    app.set("trust proxy", env.TRUST_PROXY);
  }

  app.enableCors();

  setupSwagger(app);

  await app.listen(env.PORT);
}
void bootstrap();
