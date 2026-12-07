-- AlterTable
ALTER TABLE "Question" ADD COLUMN "code" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Question_code_key" ON "Question"("code");
