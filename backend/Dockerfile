FROM maven:3.9-eclipse-temurin-17-alpine AS build
WORKDIR /app

COPY settings.xml ./settings.xml
COPY pom.xml ./pom.xml
COPY src ./src

RUN mvn -s /app/settings.xml -DskipTests package

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
ENV TZ=Asia/Shanghai
COPY --from=build /app/target/rz-train-backend-0.0.1-SNAPSHOT.jar /app/app.jar
EXPOSE 8080
ENTRYPOINT ["java","-jar","/app/app.jar"]
