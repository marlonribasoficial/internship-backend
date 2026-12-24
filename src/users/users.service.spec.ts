import { ConflictException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { User } from '../schemas/user.schema';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;
  const model = {
    findOne: jest.fn(),
    create: jest.fn(),
    findByIdAndUpdate: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getModelToken(User.name), useValue: model },
      ],
    }).compile();

    service = module.get(UsersService);
  });

  it('cria o usuário no primeiro login', async () => {
    model.findOne.mockResolvedValue(null);

    await service.findOrCreateOAuthUser({ appleId: 'apple', name: 'Ana' });

    expect(model.create).toHaveBeenCalledWith(
      expect.objectContaining({ appleId: 'apple', name: 'Ana' }),
    );
  });

  it('reaproveita o usuário que já existe', async () => {
    const user = { appleId: 'apple', save: jest.fn() };
    model.findOne.mockResolvedValue(user);

    await expect(
      service.findOrCreateOAuthUser({ appleId: 'apple', name: 'Ana' }),
    ).resolves.toBe(user);
    expect(model.create).not.toHaveBeenCalled();
  });

  it('avisa quando o nickname já está em uso', async () => {
    model.findByIdAndUpdate.mockRejectedValue(
      Object.assign(new Error('duplicate key'), { code: 11000 }),
    );

    await expect(service.updateUser('id', { nickname: 'ana' })).rejects.toThrow(
      ConflictException,
    );
  });
});
