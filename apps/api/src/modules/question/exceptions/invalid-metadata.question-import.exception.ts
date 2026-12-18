import { HttpException, HttpStatus } from '@nestjs/common'
import { QuestionImportErrorCode } from './errors/question-import.error-codes'

export class InvalidQuestionMetadataException extends HttpException {
  constructor(message?: string, code: QuestionImportErrorCode = QuestionImportErrorCode.InvalidMetadata) {
    const cause = 'metadata.json is missing or does not match the expected shape'
    super({ code, message: code }, HttpStatus.BAD_REQUEST, {
      cause: message ?? cause,
    })
  }
}
