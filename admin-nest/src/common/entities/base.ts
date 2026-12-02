import { Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

/**
 * 系统表通用基础实体字段
 */
export abstract class BaseEntity {
  // 0 代表存在，1 代表删除
  @Column({ type: 'char', name: 'del_flag', default: '0', length: 1, comment: '删除标志' })
  public delFlag: string;

  // 0 正常，1 停用
  @Column({ type: 'char', name: 'status', default: '0', length: 1, comment: '状态' })
  public status: string;

  @Column({ type: 'varchar', name: 'create_by', length: 64, default: '', comment: '创建者' })
  public createBy: string;

  @CreateDateColumn({ type: 'timestamp', name: 'create_time', nullable: true, comment: '创建时间' })
  public createTime: Date;

  @Column({ type: 'varchar', name: 'update_by', length: 64, default: '', comment: '更新者' })
  public updateBy: string;

  @UpdateDateColumn({ type: 'timestamp', name: 'update_time', nullable: true, comment: '更新时间' })
  public updateTime: Date;

  @Column({ type: 'varchar', name: 'remark', length: 500, nullable: true, default: null, comment: '备注' })
  public remark: string | null;
}
