import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddApplicantNoteToBusinessApplications1769300200000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasNote = await queryRunner.hasColumn('business_applications', 'applicant_note');
    if (hasNote) return;

    await queryRunner.addColumn(
      'business_applications',
      new TableColumn({
        name: 'applicant_note',
        type: 'text',
        isNullable: true,
      }),
    );
    await queryRunner.addColumn(
      'business_applications',
      new TableColumn({
        name: 'applicant_note_at',
        type: 'timestamptz',
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasNote = await queryRunner.hasColumn('business_applications', 'applicant_note');
    if (hasNote) {
      await queryRunner.dropColumn('business_applications', 'applicant_note_at');
      await queryRunner.dropColumn('business_applications', 'applicant_note');
    }
  }
}
