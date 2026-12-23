import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class IncreaseExplanationTextLength1792500000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.changeColumn(
      'explanations',
      'explanation_text',
      new TableColumn({ name: 'explanation_text', type: 'varchar', length: '1000' }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.changeColumn(
      'explanations',
      'explanation_text',
      new TableColumn({ name: 'explanation_text', type: 'varchar', length: '150' }),
    );
  }
}
