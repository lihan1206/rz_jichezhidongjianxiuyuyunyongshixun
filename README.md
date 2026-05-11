# 机车制动检修与运用实训软件

## 技术栈
- Frontend: HTML + CSS + JavaScript
- Backend: Java 17 + Spring Boot + Spring Data JPA
- Database: MySQL 8.0

## 启动指南
1. 确保 Docker Desktop 已启动。
2. 在项目根目录执行 `docker compose up --build`。
3. 等待后端完成初始化和数据库种子数据导入。

## 服务地址
- 前端: http://localhost:3000
- 后端接口: http://localhost:8080/api
- 后端健康检查: http://localhost:8080/actuator/health
- 数据库: localhost:3307

## 测试账号
- 管理员: admin / 123456
- 教师: teacher / 123456
- 学员: student / 123456

## 功能说明
- 登录与用户管理
- 制动系统知识库
- 制动系统结构图
- 检修流程
- 故障诊断模拟
- 制动操作实训记录
- 实训考核系统
- 成绩与结果记录
