import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { randomUUID } from "crypto";
import { Observable, tap } from "rxjs";
import { logger } from "../logger/logger";

@Injectable()
export class RequestLoggerInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    request.id = request.headers["x-request-id"] ?? randomUUID();
    const startedAt = Date.now();
    return next.handle().pipe(
      tap(() => {
        logger.info({
          requestId: request.id,
          method: request.method,
          path: request.url,
          durationMs: Date.now() - startedAt
        });
      })
    );
  }
}
