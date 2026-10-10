import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Database } from './database';
import { 
  hashPassword, 
  verifyPassword, 
  generateToken,
  authMiddleware,
  requireRole,
  AuthRequest,
  UserRole
} from './auth';

export function createAuthRoutes(db: Database): Router {
  const router = Router();

  // Check if setup is needed
  router.get('/api/auth/setup-needed', async (req: Request, res: Response) => {
    try {
      const userCount = await db.getUserCount();
      res.json({ setupNeeded: userCount === 0 });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // First-run admin setup
  router.post('/api/auth/setup', async (req: Request, res: Response) => {
    try {
      const userCount = await db.getUserCount();
      if (userCount > 0) {
        return res.status(400).json({ error: '系统已初始化' });
      }

      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ error: '用户名和密码不能为空' });
      }

      if (password.length < 8) {
        return res.status(400).json({ error: '密码至少需要8个字符' });
      }

      const hashedPassword = await hashPassword(password);
      const user = {
        id: uuidv4(),
        username,
        password: hashedPassword,
        role: 'admin' as UserRole,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await db.createUser(user);

      const token = generateToken({ id: user.id, username: user.username, role: user.role });

      res.json({
        token,
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
        },
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Login
  router.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({ error: '用户名和密码不能为空' });
      }

      const user = await db.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ error: '用户名或密码错误' });
      }

      const valid = await verifyPassword(password, user.password);
      if (!valid) {
        return res.status(401).json({ error: '用户名或密码错误' });
      }

      const token = generateToken({ id: user.id, username: user.username, role: user.role });

      res.json({
        token,
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
        },
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get current user
  router.get('/api/auth/me', authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const user = await db.getUserById(req.user!.id);
      if (!user) {
        return res.status(404).json({ error: '用户不存在' });
      }
      res.json(user);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // List users (admin only)
  router.get('/api/users', authMiddleware, requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const users = await db.listUsers();
      res.json(users);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Create user (admin only)
  router.post('/api/users', authMiddleware, requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const { username, password, role } = req.body;

      if (!username || !password || !role) {
        return res.status(400).json({ error: '用户名、密码和角色不能为空' });
      }

      if (!['admin', 'editor', 'viewer'].includes(role)) {
        return res.status(400).json({ error: '无效的角色' });
      }

      if (password.length < 8) {
        return res.status(400).json({ error: '密码至少需要8个字符' });
      }

      const existing = await db.getUserByUsername(username);
      if (existing) {
        return res.status(400).json({ error: '用户名已存在' });
      }

      const hashedPassword = await hashPassword(password);
      const user = {
        id: uuidv4(),
        username,
        password: hashedPassword,
        role,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await db.createUser(user);

      res.json({
        id: user.id,
        username: user.username,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Update user (admin only)
  router.put('/api/users/:id', authMiddleware, requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const { password, role } = req.body;
      const updates: any = {};

      if (password) {
        if (password.length < 8) {
          return res.status(400).json({ error: '密码至少需要8个字符' });
        }
        updates.password = await hashPassword(password);
      }

      if (role) {
        if (!['admin', 'editor', 'viewer'].includes(role)) {
          return res.status(400).json({ error: '无效的角色' });
        }
        updates.role = role;
      }

      await db.updateUser(req.params.id, updates);

      const user = await db.getUserById(req.params.id);
      res.json(user);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Delete user (admin only)
  router.delete('/api/users/:id', authMiddleware, requireRole('admin'), async (req: AuthRequest, res: Response) => {
    try {
      // Prevent deleting yourself
      if (req.params.id === req.user!.id) {
        return res.status(400).json({ error: '不能删除自己' });
      }

      await db.deleteUser(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
}
