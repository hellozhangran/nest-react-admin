import * as bcrypt from 'bcryptjs';
import AppDataSource from '../data-source';
import { SysDeptEntity } from '@/modules/system/dept/entities/dept.entity';
import { SysMenuEntity } from '@/modules/system/menu/entities/menu.entity';
import { SysPostEntity } from '@/modules/system/post/entities/post.entity';
import { SysRoleEntity } from '@/modules/system/role/entities/role.entity';
import { SysRoleWithMenuEntity } from '@/modules/system/role/entities/role-with-menu.entity';
import { UserEntity } from '@/modules/system/user/entities/sys-user.entity';
import { SysUserWithPostEntity } from '@/modules/system/user/entities/user-with-post.entity';
import { SysUserWithRoleEntity } from '@/modules/system/user/entities/user-with-role.entity';

/**
 * 幂等初始化基础 RBAC 数据（部门、岗位、角色、菜单、默认超级管理员）
 * 可重复执行，已存在的记录将跳过或复用，不会产生重复数据
 */
async function runSeed() {
  await AppDataSource.initialize();

  try {
    await AppDataSource.transaction(async (manager) => {
      const deptRepo = manager.getRepository(SysDeptEntity);
      const postRepo = manager.getRepository(SysPostEntity);
      const roleRepo = manager.getRepository(SysRoleEntity);
      const menuRepo = manager.getRepository(SysMenuEntity);
      const roleMenuRepo = manager.getRepository(SysRoleWithMenuEntity);
      const userRepo = manager.getRepository(UserEntity);
      const userRoleRepo = manager.getRepository(SysUserWithRoleEntity);
      const userPostRepo = manager.getRepository(SysUserWithPostEntity);

      // 1. 初始化默认部门（根部门 + 研发部门）
      let rootDept = await deptRepo.findOne({ where: { deptName: '总公司', parentId: 0 } });
      if (!rootDept) {
        rootDept = await deptRepo.save(
          deptRepo.create({
            parentId: 0,
            ancestors: '0',
            deptName: '总公司',
            orderNum: 0,
            leader: 'Admin',
            phone: '13800000000',
            email: 'admin@example.com',
            status: '0',
            delFlag: '0',
            createBy: 'system',
            updateBy: 'system',
          }),
        );
      }

      let devDept = await deptRepo.findOne({ where: { deptName: '研发部门', parentId: rootDept.deptId } });
      if (!devDept) {
        devDept = await deptRepo.save(
          deptRepo.create({
            parentId: rootDept.deptId,
            ancestors: `0,${rootDept.deptId}`,
            deptName: '研发部门',
            orderNum: 1,
            leader: 'Admin',
            phone: '13800000000',
            email: 'dev@example.com',
            status: '0',
            delFlag: '0',
            createBy: 'system',
            updateBy: 'system',
          }),
        );
      }

      // 2. 初始化默认岗位
      const postSeeds = [
        { postCode: 'ceo', postName: '董事长', postSort: 1, remark: '系统初始化默认岗位' },
        { postCode: 'se', postName: '研发工程师', postSort: 2, remark: '系统初始化默认岗位' },
      ];
      const savedPosts: SysPostEntity[] = [];
      for (const item of postSeeds) {
        let post = await postRepo.findOne({ where: { postCode: item.postCode } });
        if (!post) {
          post = await postRepo.save(
            postRepo.create({
              ...item,
              status: '0',
              delFlag: '0',
              createBy: 'system',
              updateBy: 'system',
            }),
          );
        }
        savedPosts.push(post);
      }

      // 3. 初始化默认角色
      let adminRole = await roleRepo.findOne({ where: { roleKey: 'admin' } });
      if (!adminRole) {
        adminRole = await roleRepo.save(
          roleRepo.create({
            roleName: '超级管理员',
            roleKey: 'admin',
            roleSort: 1,
            dataScope: '1',
            menuCheckStrictly: true,
            deptCheckStrictly: true,
            status: '0',
            delFlag: '0',
            createBy: 'system',
            updateBy: 'system',
            remark: '超级管理员',
          }),
        );
      }

      let commonRole = await roleRepo.findOne({ where: { roleKey: 'common' } });
      if (!commonRole) {
        commonRole = await roleRepo.save(
          roleRepo.create({
            roleName: '普通角色',
            roleKey: 'common',
            roleSort: 2,
            dataScope: '2',
            menuCheckStrictly: true,
            deptCheckStrictly: true,
            status: '0',
            delFlag: '0',
            createBy: 'system',
            updateBy: 'system',
            remark: '普通角色',
          }),
        );
      }

      // 4. 初始化基础系统管理菜单
      let systemMenu = await menuRepo.findOne({ where: { path: 'system', parentId: 0 } });
      if (!systemMenu) {
        systemMenu = await menuRepo.save(
          menuRepo.create({
            menuName: '系统管理',
            parentId: 0,
            orderNum: 1,
            path: 'system',
            component: '',
            query: '',
            isFrame: '1',
            isCache: '0',
            menuType: 'M',
            visible: '0',
            status: '0',
            delFlag: '0',
            perms: '',
            icon: 'solar:settings-bold-duotone',
            createBy: 'system',
            updateBy: 'system',
            remark: '系统管理目录',
          }),
        );
      }

      const subMenuSeeds = [
        {
          menuName: '用户管理',
          orderNum: 1,
          path: 'user',
          component: 'system/user/index',
          perms: 'system:user:list',
          icon: 'solar:user-bold-duotone',
        },
        {
          menuName: '角色管理',
          orderNum: 2,
          path: 'role',
          component: 'system/role/index',
          perms: 'system:role:list',
          icon: 'solar:shield-user-bold-duotone',
        },
        {
          menuName: '菜单管理',
          orderNum: 3,
          path: 'menu',
          component: 'system/menu/index',
          perms: 'system:menu:list',
          icon: 'solar:hamburger-menu-bold-duotone',
        },
        {
          menuName: '部门管理',
          orderNum: 4,
          path: 'dept',
          component: 'system/dept/index',
          perms: 'system:dept:list',
          icon: 'solar:buildings-2-bold-duotone',
        },
        {
          menuName: '岗位管理',
          orderNum: 5,
          path: 'post',
          component: 'system/post/index',
          perms: 'system:post:list',
          icon: 'solar:suitcase-bold-duotone',
        },
      ];

      const allMenus: SysMenuEntity[] = [systemMenu];
      for (const item of subMenuSeeds) {
        let menu = await menuRepo.findOne({
          where: { path: item.path, parentId: systemMenu.menuId },
        });
        if (!menu) {
          menu = await menuRepo.save(
            menuRepo.create({
              ...item,
              parentId: systemMenu.menuId,
              query: '',
              isFrame: '1',
              isCache: '0',
              menuType: 'C',
              visible: '0',
              status: '0',
              delFlag: '0',
              createBy: 'system',
              updateBy: 'system',
            }),
          );
        }
        allMenus.push(menu);
      }

      // 绑定超级管理员角色与基础菜单（幂等）
      for (const menu of allMenus) {
        const exists = await roleMenuRepo.findOne({
          where: { roleId: adminRole.roleId, menuId: menu.menuId },
        });
        if (!exists) {
          await roleMenuRepo.save({ roleId: adminRole.roleId, menuId: menu.menuId });
        }
      }

      // 5. 初始化默认超级管理员账号（密码可通过 SEED_ADMIN_PASSWORD 环境变量覆盖，默认 123456）
      const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim() || '123456';
      let adminUser = await userRepo.findOne({ where: { userName: 'admin' } });
      if (!adminUser) {
        const passwordHash = bcrypt.hashSync(adminPassword, 10);
        adminUser = await userRepo.save(
          userRepo.create({
            deptId: devDept.deptId,
            userName: 'admin',
            nickName: '超级管理员',
            userType: '00',
            email: 'admin@example.com',
            phonenumber: '13800000000',
            sex: '0',
            avatar: '',
            password: passwordHash,
            loginIp: '127.0.0.1',
            status: '0',
            delFlag: '0',
            createBy: 'system',
            updateBy: 'system',
            remark: '系统默认管理员账号',
          }),
        );
      }

      // 绑定管理员用户与角色、岗位（幂等）
      const hasUserRole = await userRoleRepo.findOne({
        where: { userId: adminUser.userId, roleId: adminRole.roleId },
      });
      if (!hasUserRole) {
        await userRoleRepo.save({ userId: adminUser.userId, roleId: adminRole.roleId });
      }

      const defaultPost = savedPosts[0];
      if (defaultPost) {
        const hasUserPost = await userPostRepo.findOne({
          where: { userId: adminUser.userId, postId: defaultPost.postId },
        });
        if (!hasUserPost) {
          await userPostRepo.save({ userId: adminUser.userId, postId: defaultPost.postId });
        }
      }

      console.log(
        `[seed] 初始化完成：部门(2)、岗位(${savedPosts.length})、角色(2)、菜单(${allMenus.length})、管理员账号(${adminUser.userName})`,
      );
    });
  } finally {
    await AppDataSource.destroy();
  }
}

runSeed().catch((err) => {
  console.error('[seed] 初始化失败:', err);
  process.exit(1);
});
