FROM eclipse-temurin:25-jdk AS builder

WORKDIR /app

COPY gradlew gradlew
COPY gradle gradle
COPY build.gradle.kts build.gradle.kts
COPY settings.gradle.kts settings.gradle.kts

RUN chmod +x /app/gradlew
RUN ./gradlew --no-daemon dependencies || true

COPY src /app/src

RUN ./gradlew --no-daemon clean bootJar

# ---- RUNTIME IMAGE ----
FROM eclipse-temurin:25-jre-alpine

RUN apk add --no-cache wget

ENV TZ=UTC \
    SPRING_PROFILES_ACTIVE=default

WORKDIR /app

COPY --from=builder /app/build/libs/*.jar /app/app.jar

RUN wget -O /app/opentelemetry-javaagent.jar \
  https://github.com/open-telemetry/opentelemetry-java-instrumentation/releases/latest/download/opentelemetry-javaagent.jar

EXPOSE 8080

HEALTHCHECK --interval=5s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/actuator/health | grep UP || exit 1

ENTRYPOINT ["java", "-javaagent:/app/opentelemetry-javaagent.jar", "-jar", "/app/app.jar"]
