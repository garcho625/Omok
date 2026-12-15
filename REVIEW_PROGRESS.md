# 증강오목 개발 기록

초기 main af3d051에는 README.md만 존재. 원본 문구는 Git에 보존. 각 항목의 기준은 직전 커밋이며 해당 단계 해시는 git log --oneline으로 확인. 중단 시 마지막 항목과 git status를 확인하고 npm ci, npm run build, npm test 후 다음 단계부터 진행.

## 1. Node 프로젝트와 단일 HTML 빌드 구성 (기준 af3d051)
package.json, ws 잠금 파일, 템플릿과 빌드 스크립트 생성. Node 24에서 HTML 생성 및 동일성 확인. 아직 게임 로직 없음.
다음: 기본 판정.
