import { NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { PostsService } from '../posts/posts.service';
import { Reaction, Type } from '../schemas/reaction.schema';
import { ReactionsService } from './reactions.service';

const POST_ID = '665f1f77bcf86cd799439011';
const USER_ID = '665f1f77bcf86cd799439012';

describe('ReactionsService', () => {
  let service: ReactionsService;
  const model = {
    findOne: jest.fn(),
    create: jest.fn(),
    findByIdAndDelete: jest.fn(),
  };
  const posts = { getPostById: jest.fn(), updateStats: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    posts.getPostById.mockResolvedValue({ _id: POST_ID });

    const module = await Test.createTestingModule({
      providers: [
        ReactionsService,
        { provide: getModelToken(Reaction.name), useValue: model },
        { provide: PostsService, useValue: posts },
      ],
    }).compile();

    service = module.get(ReactionsService);
  });

  it('cria a reação e soma no contador', async () => {
    model.findOne.mockResolvedValue(null);

    const result = await service.react(POST_ID, USER_ID, Type.like);

    expect(result).toEqual({ action: 'added', type: 'like' });
    expect(posts.updateStats).toHaveBeenCalledWith(POST_ID, 'like', 1);
  });

  it('remove a reação quando o tipo é o mesmo', async () => {
    model.findOne.mockResolvedValue({ _id: 'r1', type: Type.like });

    const result = await service.react(POST_ID, USER_ID, Type.like);

    expect(result).toEqual({ action: 'removed', type: 'like' });
    expect(model.findByIdAndDelete).toHaveBeenCalledWith('r1');
    expect(posts.updateStats).toHaveBeenCalledWith(POST_ID, 'like', -1);
  });

  it('troca like por dislike e acerta os dois contadores', async () => {
    model.findOne.mockResolvedValue({ type: Type.like, save: jest.fn() });

    const result = await service.react(POST_ID, USER_ID, Type.dislike);

    expect(result).toEqual({ action: 'switched', from: 'like', to: 'dislike' });
    expect(posts.updateStats).toHaveBeenCalledWith(POST_ID, 'like', -1);
    expect(posts.updateStats).toHaveBeenCalledWith(POST_ID, 'dislike', 1);
  });

  it('recusa um post que não existe', async () => {
    posts.getPostById.mockResolvedValue(null);

    await expect(service.react(POST_ID, USER_ID, Type.like)).rejects.toThrow(
      NotFoundException,
    );
  });
});
